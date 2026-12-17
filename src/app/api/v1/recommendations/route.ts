import { farmsFor, ok, route } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = route(async (req, { user }) => {
  const farmId = req.nextUrl.searchParams.get("farmId");
  const ids = new Set(farmsFor(user).filter((f) => !farmId || f.id === farmId).map((f) => f.id));
  const zones = db().farm_zones;
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  const recs = db().recommendations.filter((r) => ids.has(r.farmId)).map((r) => ({ ...r, zoneName: zones.find((z) => z.id === r.zoneId)?.name })).sort((a, b) => (a.status === b.status ? order[a.priority] - order[b.priority] : a.status === "open" ? -1 : 1));
  return ok({ recommendations: recs });
});
