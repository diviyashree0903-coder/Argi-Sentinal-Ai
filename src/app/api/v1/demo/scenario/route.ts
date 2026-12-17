import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, HttpError, ok, route } from "@/lib/api";
import { farmIntel, syncRecommendations } from "@/lib/conditions";
import { db, mutate } from "@/lib/db";

const presets = {
  dry: { moisture: -12 },
  heat: { temp: 7 },
  disease: { disease: 0.8 },
  offline: { offline: true },
  rain: { rain: 35, moisture: 6 },
  recovery: { recovery: 1, disease: 0, moisture: 0, temp: 0, offline: false },
  reset: { moisture: 0, temp: 0, disease: 0, offline: false, rain: 0, recovery: 0 },
} as const;

const schema = z.object({ farmId: z.string(), preset: z.enum(Object.keys(presets) as [keyof typeof presets, ...(keyof typeof presets)[]]) });

/** Demo control panel: apply simulated conditions to a demo farm. */
export const POST = route(async (req, { user }) => {
  const b = await body(req, schema);
  const farm = farmFor(user, b.farmId);
  if (!farm.demo) throw new HttpError(400, "not_demo", "Scenarios can only be applied to demo farms");
  mutate((d) => {
    const f = d.farms.find((x) => x.id === farm.id)!;
    const p = presets[b.preset] as Partial<typeof f.scenario>;
    if (b.preset === "reset" || b.preset === "recovery") Object.assign(f.scenario, p);
    else {
      f.scenario.recovery = 0;
      for (const [k, v] of Object.entries(p)) {
        const key = k as keyof typeof f.scenario;
        if (typeof v === "number") (f.scenario[key] as number) = Math.max(-30, Math.min(60, (f.scenario[key] as number) + v));
        else (f.scenario[key] as boolean) = v as boolean;
      }
      f.scenario.disease = Math.min(1, f.scenario.disease);
    }
    // force fresh virtual readings so the effect shows immediately
    const devs = new Set(d.sensor_devices.filter((x) => x.farmId === f.id).map((x) => x.id));
    const cutoff = Date.now() - 61000;
    for (const r of d.sensor_readings) if (devs.has(r.deviceId) && new Date(r.ts).getTime() > cutoff) r.ts = new Date(cutoff).toISOString();
  });
  const fresh = db().farms.find((f) => f.id === farm.id)!;
  const intel = await farmIntel(fresh);
  syncRecommendations(fresh, intel.zones);
  audit(user.id, "demo.scenario", { preset: b.preset });
  return ok({ scenario: fresh.scenario, score: intel.score });
});
