import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, farmsFor, ok, route } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";

export const GET = route(async (_req, { user }) => {
  const d = db();
  const ids = new Set(farmsFor(user).map((f) => f.id));
  let list = d.consultations.filter((c) => ids.has(c.farmId));
  if (user.role === "farmer") list = list.filter((c) => c.farmerId === user.id);
  const enrich = list.map((c) => ({
    ...c,
    farmName: d.farms.find((f) => f.id === c.farmId)?.name,
    zoneName: d.farm_zones.find((z) => z.id === c.zoneId)?.name,
    farmerName: d.users.find((u) => u.id === c.farmerId)?.name,
    expertName: d.users.find((u) => u.id === c.expertId)?.name,
    scan: c.scanId ? d.crop_scans.find((s) => s.id === c.scanId) : undefined,
  }));
  return ok({ consultations: enrich.reverse() });
});

const schema = z.object({ farmId: z.string(), zoneId: z.string().optional(), scanId: z.string().optional(), subject: z.string().min(3).max(140), message: z.string().min(3).max(2000) });

export const POST = route(async (req, { user }) => {
  const b = await body(req, schema);
  farmFor(user, b.farmId, true);
  const c = { id: id("c_"), farmerId: user.id, farmId: b.farmId, zoneId: b.zoneId, scanId: b.scanId, subject: b.subject, status: "open" as const, messages: [{ from: user.id, fromName: user.name, role: user.role, text: b.message, at: now() }], createdAt: now() };
  mutate((d) => {
    d.consultations.push(c);
    for (const ex of d.users.filter((u) => u.role === "expert" && u.demo === user.demo)) d.notifications.push({ id: id("n_"), userId: ex.id, category: "expert", title: "New consultation request", body: b.subject, read: false, createdAt: now() });
  });
  audit(user.id, "consultation.create", { id: c.id });
  return ok({ consultation: c }, 201);
});
