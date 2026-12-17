import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, HttpError, ok, route } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";

export const GET = route(async (_req, { user, params }) => {
  const scan = db().crop_scans.find((s) => s.id === params.id);
  if (!scan) throw new HttpError(404, "not_found", "Scan not found");
  farmFor(user, scan.farmId);
  const history = db().crop_scans.filter((s) => s.zoneId === scan.zoneId && s.id !== scan.id).slice(-5).reverse();
  return ok({ scan, history });
});

const review = z.object({ status: z.enum(["approved", "corrected"]), diagnosis: z.string().max(120).optional(), note: z.string().min(3).max(1000) });

/** Expert verification. Only reviewed findings get the verification badge. */
export const PATCH = route(async (req, { user, params }) => {
  const b = await body(req, review);
  const scan = db().crop_scans.find((s) => s.id === params.id);
  if (!scan) throw new HttpError(404, "not_found", "Scan not found");
  farmFor(user, scan.farmId);
  const farm = db().farms.find((f) => f.id === scan.farmId)!;
  mutate((d) => {
    const s = d.crop_scans.find((x) => x.id === scan.id)!;
    s.review = { expertId: user.id, expertName: user.name, status: b.status, diagnosis: b.diagnosis, note: b.note, at: now() };
    d.notifications.push({ id: id("n_"), userId: farm.ownerId, category: "expert", title: `Expert ${b.status} your ${scan.crop} scan`, body: b.note.slice(0, 140), read: false, createdAt: now() });
    if (b.status === "corrected" || b.diagnosis) {
      d.recommendations.push({ id: id("rec_"), farmId: farm.id, zoneId: scan.zoneId, title: `Expert guidance: ${b.diagnosis ?? scan.result.category}`, detail: b.note, category: "expert", priority: "high", cost: "low", source: "expert", status: "open", createdAt: now(), key: `${scan.id}:expert` });
    }
  });
  audit(user.id, "expert.review_scan", { scanId: scan.id, status: b.status });
  return ok({ reviewed: true });
}, { roles: ["expert", "admin"] });
