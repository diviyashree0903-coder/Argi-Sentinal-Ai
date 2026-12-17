import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, HttpError, ok, route } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";

const schema = z.object({ status: z.enum(["open", "done", "dismissed"]), recoveryNote: z.string().max(500).optional(), waterLitres: z.number().min(0).optional() });

export const PATCH = route(async (req, { user, params }) => {
  const b = await body(req, schema);
  const rec = db().recommendations.find((r) => r.id === params.id);
  if (!rec) throw new HttpError(404, "not_found", "Recommendation not found");
  farmFor(user, rec.farmId, true);
  mutate((d) => {
    const r = d.recommendations.find((x) => x.id === rec.id)!;
    r.status = b.status;
    r.recoveryNote = b.recoveryNote ?? r.recoveryNote;
    r.completedAt = b.status === "done" ? now() : undefined;
    if (b.status === "done") {
      const type = r.category === "irrigation" ? "irrigation" : r.category === "nutrient" ? "soil-test" : r.category === "disease" || r.category === "pest" ? "treatment" : "inspection";
      d.interventions.push({ id: id("iv_"), farmId: r.farmId, zoneId: r.zoneId, recommendationId: r.id, action: r.title, type, waterLitres: b.waterLitres, areaShare: 0.25, at: now() });
    }
  });
  audit(user.id, "recommendation.update", { id: rec.id, status: b.status });
  return ok({ updated: true });
});
