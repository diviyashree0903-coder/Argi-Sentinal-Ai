import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmsFor, ok, route } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";
import { latlng, makeZone, zoneSchema } from "@/lib/farms";
import type { Farm } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  place: z.string().trim().max(120).default(""),
  location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  sizeAcres: z.number().positive().max(100000),
  unit: z.enum(["acres", "hectares"]).default("acres"),
  irrigation: z.string().max(40).default("Drip"),
  soilType: z.string().max(40).default("Loam"),
  boundary: z.array(latlng).min(3).max(500),
  zones: z.array(zoneSchema).max(50).default([]),
});

export const GET = route(async (_req, { user }) => {
  const d = db();
  const farms = farmsFor(user).map((f) => ({ ...f, zones: d.farm_zones.filter((z) => z.farmId === f.id).map(({ satellite: _s, ...z }) => (void _s, z)) }));
  return ok({ farms });
});

export const POST = route(async (req, { user }) => {
  const b = await body(req, schema);
  const farm: Farm = {
    id: id("f_"),
    ownerId: user.id,
    name: b.name,
    place: b.place,
    location: b.location,
    sizeAcres: b.unit === "hectares" ? Math.round(b.sizeAcres * 2.471 * 100) / 100 : b.sizeAcres,
    unit: b.unit,
    irrigation: b.irrigation,
    soilType: b.soilType,
    boundary: b.boundary,
    demo: user.demo,
    scenario: { moisture: 0, temp: 0, disease: 0, offline: false, rain: 0, recovery: 0 },
    createdAt: now(),
  };
  const zones = b.zones.map((z, k) => makeZone(farm.id, z, k));
  mutate((d) => {
    d.farms.push(farm);
    d.farm_zones.push(...zones);
    const u = d.users.find((x) => x.id === user.id);
    if (u) u.onboarded = true;
  });
  audit(user.id, "farm.create", { farmId: farm.id, zones: zones.length });
  return ok({ farm, zones }, 201);
}, { roles: ["farmer", "manager", "admin"] });
