import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, HttpError, ok, route } from "@/lib/api";
import { db, mutate } from "@/lib/db";

export const GET = route(async (_req, { user, params }) => {
  const farm = farmFor(user, params.id);
  const zones = db().farm_zones.filter((z) => z.farmId === farm.id);
  return ok({ farm, zones });
});

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  place: z.string().max(120).optional(),
  sizeAcres: z.number().positive().optional(),
  irrigation: z.string().max(40).optional(),
  soilType: z.string().max(40).optional(),
  boundary: z.array(z.tuple([z.number(), z.number()])).min(3).optional(),
  location: z.object({ lat: z.number(), lng: z.number() }).optional(),
});

export const PATCH = route(async (req, { user, params }) => {
  const farm = farmFor(user, params.id, true);
  const b = await body(req, schema);
  const updated = mutate((d) => Object.assign(d.farms.find((f) => f.id === farm.id)!, b));
  audit(user.id, "farm.update", { farmId: farm.id, fields: Object.keys(b) });
  return ok({ farm: updated });
});

export const DELETE = route(async (_req, { user, params }) => {
  const farm = farmFor(user, params.id, true);
  if (farm.demo) throw new HttpError(400, "demo_farm", "The demo farm cannot be deleted. Use Demo → Reset instead.");
  mutate((d) => {
    const zoneIds = new Set(d.farm_zones.filter((z) => z.farmId === farm.id).map((z) => z.id));
    d.farms = d.farms.filter((f) => f.id !== farm.id);
    d.farm_zones = d.farm_zones.filter((z) => z.farmId !== farm.id);
    d.sensor_devices = d.sensor_devices.filter((x) => x.farmId !== farm.id);
    d.sensor_readings = d.sensor_readings.filter((r) => !zoneIds.has(r.zoneId));
    d.recommendations = d.recommendations.filter((r) => r.farmId !== farm.id);
    d.interventions = d.interventions.filter((r) => r.farmId !== farm.id);
  });
  audit(user.id, "farm.delete", { farmId: farm.id });
  return ok({ deleted: true });
});
