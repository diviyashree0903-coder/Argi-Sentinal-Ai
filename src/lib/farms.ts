import "server-only";
import { z } from "zod";
import { id } from "./db";
import { CROP_NAMES } from "./knowledge";
import { simulateSatellite } from "./seed";
import type { Zone } from "./types";

export const latlng = z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)]);
export const zoneSchema = z.object({
  name: z.string().trim().min(1).max(40),
  crop: z.enum(CROP_NAMES as [string, ...string[]]),
  variety: z.string().max(60).optional(),
  sowingDate: z.string().optional(),
  harvestDate: z.string().optional(),
  stage: z.string().max(40).default("Vegetative"),
  polygon: z.array(latlng).min(3).max(200),
});


export function makeZone(farmId: string, z: z.infer<typeof zoneSchema>, k: number): Zone {
  // Real Sentinel-2 processing requires Copernicus credentials; until then zones get labelled simulated observations.
  const profile = { moisture: 32, airTemp: 28, humidity: 68, ph: 6.6, ec: 0.8, ndvi: 0.62 + (k % 3) * 0.03, ndre: 0.32, ndmi: 0.25 };
  return { id: id("z_"), farmId, ...z, profile, satellite: simulateSatellite(profile, Date.now() % 10000 + k, { ndvi: 0.05, ndre: 0.02, ndmi: 0.02 }) };
}

