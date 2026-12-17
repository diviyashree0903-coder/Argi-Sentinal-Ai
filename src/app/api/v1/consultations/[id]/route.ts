import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, HttpError, ok, route } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";

const schema = z.object({ message: z.string().min(1).max(2000).optional(), status: z.enum(["open", "in_review", "resolved"]).optional(), scheduledFor: z.string().optional(), assignToMe: z.boolean().optional() });

export const PATCH = route(async (req, { user, params }) => {
  const b = await body(req, schema);
  const c = db().consultations.find((x) => x.id === params.id);
  if (!c) throw new HttpError(404, "not_found", "Consultation not found");
  farmFor(user, c.farmId);
  if (user.role === "farmer" && c.farmerId !== user.id) throw new HttpError(403, "forbidden", "Not your consultation");
  if ((b.assignToMe || b.scheduledFor) && user.role !== "expert" && user.role !== "admin") throw new HttpError(403, "forbidden", "Only experts can do this");
  mutate((d) => {
    const x = d.consultations.find((y) => y.id === c.id)!;
    if (b.message) x.messages.push({ from: user.id, fromName: user.name, role: user.role, text: b.message, at: now() });
    if (b.status) x.status = b.status;
    if (b.scheduledFor) x.scheduledFor = b.scheduledFor;
    if (b.assignToMe) { x.expertId = user.id; if (x.status === "open") x.status = "in_review"; }
    const notify = user.id === x.farmerId ? x.expertId : x.farmerId;
    if (notify) d.notifications.push({ id: id("n_"), userId: notify, category: "expert", title: `Update on “${x.subject}”`, body: b.message?.slice(0, 140) ?? `Status: ${x.status}`, read: false, createdAt: now() });
  });
  audit(user.id, "consultation.update", { id: c.id });
  return ok({ updated: true });
});
