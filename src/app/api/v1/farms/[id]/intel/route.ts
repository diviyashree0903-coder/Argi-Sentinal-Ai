import { farmFor, ok, route } from "@/lib/api";
import { farmIntel, labelStress, syncRecommendations } from "@/lib/conditions";
import { db } from "@/lib/db";

/** Aggregated live intelligence for one farm: zone assessments, weather, alerts. */
export const GET = route(async (_req, { user, params }) => {
  const farm = farmFor(user, params.id);
  const intel = await farmIntel(farm);
  if (farm.ownerId === user.id) syncRecommendations(farm, intel.zones);
  const d = db();
  const recs = d.recommendations.filter((r) => r.farmId === farm.id && r.status === "open");
  const scans = d.crop_scans.filter((s) => s.farmId === farm.id).slice(-5).reverse().map(({ thumbnail, ...s }) => ({ ...s, thumbnail }));
  return ok({
    farm,
    score: intel.score,
    weather: intel.weather,
    zones: intel.zones.map((z) => ({
      id: z.zone.id,
      name: z.zone.name,
      crop: z.zone.crop,
      stage: z.zone.stage,
      polygon: z.zone.polygon,
      device: z.device,
      reading: z.reading,
      satellite: z.satellite,
      assessment: { ...z.assessment, label: labelStress(z.assessment.stressType) },
    })),
    openRecommendations: recs.length,
    recentScans: scans,
  });
});
