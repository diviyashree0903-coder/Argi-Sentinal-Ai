import { z } from "zod";
import { body, farmFor, ok, route } from "@/lib/api";
import { farmIntel } from "@/lib/conditions";
import { ruleEngine } from "@/lib/engine";
import { CROP_NAMES } from "@/lib/knowledge";

const sig = z.number().nullable().optional();
const manual = z.object({
  mode: z.literal("manual"),
  crop: z.enum(CROP_NAMES as [string, ...string[]]),
  stage: z.string().default("Vegetative"),
  soilMoisture: sig, airTemp: sig, humidity: sig, ph: sig, ndvi: sig, ndre: sig, ndmi: sig, rainfall24h: sig,
});
const farmMode = z.object({ mode: z.literal("farm"), farmId: z.string() });

/** Run the fusion engine on manual inputs (simulator) or on a farm's live data. */
export const POST = route(async (req, { user }) => {
  const b = await body(req, z.discriminatedUnion("mode", [manual, farmMode]));
  if (b.mode === "farm") {
    const intel = await farmIntel(farmFor(user, b.farmId));
    return ok({ assessments: intel.zones.map((z) => z.assessment), score: intel.score });
  }
  const s = (v: number | null | undefined) => (v == null ? null : { value: v, origin: "manual" as const });
  const assessment = ruleEngine.assess({
    zoneId: "manual", zoneName: "this field", crop: b.crop, stage: b.stage,
    soilMoisture: s(b.soilMoisture), airTemp: s(b.airTemp), humidity: s(b.humidity), ph: s(b.ph), ndvi: s(b.ndvi), ndre: s(b.ndre), ndmi: s(b.ndmi), rainfall24h: s(b.rainfall24h),
  });
  return ok({ assessment });
});
