import { farmsFor, ok, route } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = route(async (req, { user }) => {
  const farmId = req.nextUrl.searchParams.get("farmId");
  const pending = req.nextUrl.searchParams.get("pending") === "1";
  const ids = new Set(farmsFor(user).map((f) => f.id));
  let scans = db().crop_scans.filter((s) => ids.has(s.farmId) && (!farmId || s.farmId === farmId));
  if (pending) scans = scans.filter((s) => !s.review);
  const zones = db().farm_zones;
  return ok({ scans: scans.slice().reverse().map((s) => ({ ...s, zoneName: zones.find((z) => z.id === s.zoneId)?.name })) });
});
