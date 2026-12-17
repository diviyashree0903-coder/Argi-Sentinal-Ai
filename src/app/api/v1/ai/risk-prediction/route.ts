import { farmFor, ok, route } from "@/lib/api";
import { farmIntel } from "@/lib/conditions";
import { outbreakRisk } from "@/lib/engine";

/** Explainable outbreak risk estimates per zone for the next 7 days. */
export const GET = route(async (req, { user }) => {
  const farm = farmFor(user, req.nextUrl.searchParams.get("farmId") ?? "");
  const { zones, weather } = await farmIntel(farm);
  const fc = weather.daily.map((d) => ({ temp: (d.tMax + d.tMin) / 2, humidity: Math.min(100, d.humidity + farm.scenario.disease * 10), rain: d.rain + (farm.scenario.rain ? farm.scenario.rain / 3 : 0), wind: d.wind }));
  const out = zones.map((z) => ({
    zoneId: z.zone.id,
    zoneName: z.zone.name,
    crop: z.zone.crop,
    polygon: z.zone.polygon,
    ...outbreakRisk({ crop: z.zone.crop, stage: z.zone.stage, forecast: fc, neighbourDisease: !!z.inputs.neighbourDisease, history: z.inputs.diseaseBoost ?? 0 }),
  }));
  return ok({ dates: weather.daily.map((d) => d.date), zones: out, weatherSource: weather.source, disclaimer: "Risk estimates, not confirmed future outbreaks." });
});
export const POST = GET;
