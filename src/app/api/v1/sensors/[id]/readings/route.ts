import { farmFor, HttpError, ok, route } from "@/lib/api";
import { tickSensors } from "@/lib/conditions";
import { db } from "@/lib/db";

export const GET = route(async (req, { user, params }) => {
  const dev = db().sensor_devices.find((d) => d.id === params.id);
  if (!dev) throw new HttpError(404, "not_found", "Device not found");
  const farm = farmFor(user, dev.farmId);
  tickSensors(farm);
  const hours = Math.min(24 * 14, Number(req.nextUrl.searchParams.get("hours") ?? 48));
  const since = Date.now() - hours * 3600000;
  const readings = db().sensor_readings.filter((r) => r.deviceId === dev.id && new Date(r.ts).getTime() >= since);
  return ok({ device: { ...dev, apiKeyHash: undefined }, readings });
});
