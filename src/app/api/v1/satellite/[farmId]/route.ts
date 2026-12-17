import { farmFor, ok, route } from "@/lib/api";
import { db } from "@/lib/db";

/** Satellite vegetation-index time series per zone. Simulated observations are flagged in `source`. */
export const GET = route(async (req, { user, params }) => {
  const farm = farmFor(user, params.farmId);
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  const zones = db().farm_zones.filter((z) => z.farmId === farm.id).map((z) => ({
    id: z.id,
    name: z.name,
    crop: z.crop,
    polygon: z.polygon,
    observations: z.satellite.filter((o) => (!from || o.date >= from) && (!to || o.date <= to)),
  }));
  const simulated = zones.some((z) => z.observations.some((o) => o.source === "simulated"));
  return ok({
    farm: { id: farm.id, name: farm.name, boundary: farm.boundary, location: farm.location },
    zones,
    simulated,
    note: simulated
      ? "Demo Data: simulated Sentinel-2-like observations (5-day revisit, cloud-masked). Configure Copernicus Data Space credentials to ingest real imagery."
      : "Sentinel-2 L2A observations via Copernicus Data Space.",
  });
});
