import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, farmsFor, ok, route } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";

export const GET = route(async (req, { user }) => {
  const farmId = req.nextUrl.searchParams.get("farmId");
  const ids = new Set(farmsFor(user).filter((f) => !farmId || f.id === farmId).map((f) => f.id));
  const zones = db().farm_zones;
  return ok({ interventions: db().interventions.filter((i) => ids.has(i.farmId)).map((i) => ({ ...i, zoneName: zones.find((z) => z.id === i.zoneId)?.name })).reverse() });
});

const schema = z.object({
  farmId: z.string(), zoneId: z.string(), action: z.string().min(2).max(200),
  type: z.enum(["irrigation", "treatment", "inspection", "soil-test", "other"]),
  waterLitres: z.number().min(0).max(1e7).optional(), chemicalUsed: z.string().max(120).optional(), areaShare: z.number().min(0).max(1).optional(),
});

export const POST = route(async (req, { user }) => {
  const b = await body(req, schema);
  farmFor(user, b.farmId, true);
  const iv = { id: id("iv_"), ...b, at: now() };
  mutate((d) => d.interventions.push(iv));
  audit(user.id, "intervention.create", { id: iv.id, type: b.type });
  return ok({ intervention: iv }, 201);
});
