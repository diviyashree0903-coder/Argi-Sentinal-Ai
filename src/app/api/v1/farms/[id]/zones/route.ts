import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, HttpError, ok, route } from "@/lib/api";
import { mutate } from "@/lib/db";
import { makeZone, zoneSchema } from "@/lib/farms";

export const POST = route(async (req, { user, params }) => {
  const farm = farmFor(user, params.id, true);
  const zone = makeZone(farm.id, await body(req, zoneSchema), Math.floor(Math.random() * 10));
  mutate((d) => d.farm_zones.push(zone));
  audit(user.id, "zone.create", { farmId: farm.id, zoneId: zone.id });
  return ok({ zone }, 201);
});

const patch = z.object({ zoneId: z.string(), name: z.string().max(40).optional(), crop: z.string().optional(), stage: z.string().optional(), variety: z.string().optional(), polygon: z.array(z.tuple([z.number(), z.number()])).min(3).optional() });

export const PATCH = route(async (req, { user, params }) => {
  const farm = farmFor(user, params.id, true);
  const { zoneId, ...rest } = await body(req, patch);
  const zone = mutate((d) => {
    const zn = d.farm_zones.find((x) => x.id === zoneId && x.farmId === farm.id);
    if (!zn) throw new HttpError(404, "not_found", "Zone not found");
    return Object.assign(zn, rest);
  });
  audit(user.id, "zone.update", { zoneId });
  return ok({ zone });
});
