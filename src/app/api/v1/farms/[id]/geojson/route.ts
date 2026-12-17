import { NextResponse } from "next/server";
import { farmFor, route } from "@/lib/api";
import { db } from "@/lib/db";

const ring = (pts: [number, number][]) => {
  const c = pts.map(([lat, lng]) => [lng, lat]);
  return [...c, c[0]];
};

export const GET = route(async (_req, { user, params }) => {
  const farm = farmFor(user, params.id);
  const zones = db().farm_zones.filter((z) => z.farmId === farm.id);
  const fc = {
    type: "FeatureCollection",
    features: [
      { type: "Feature", properties: { kind: "farm", id: farm.id, name: farm.name, sizeAcres: farm.sizeAcres }, geometry: { type: "Polygon", coordinates: [ring(farm.boundary)] } },
      ...zones.map((z) => ({ type: "Feature", properties: { kind: "zone", id: z.id, name: z.name, crop: z.crop, stage: z.stage }, geometry: { type: "Polygon", coordinates: [ring(z.polygon)] } })),
    ],
  };
  return new NextResponse(JSON.stringify(fc, null, 2), { headers: { "content-type": "application/geo+json", "content-disposition": `attachment; filename="${farm.name.replace(/\W+/g, "-")}.geojson"` } });
});
