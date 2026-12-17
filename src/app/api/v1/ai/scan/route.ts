import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, HttpError, ok, route } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";
import { CROP_NAMES } from "@/lib/knowledge";
import { classify } from "@/lib/scanner";
import type { Scan } from "@/lib/types";

const features = z.object({
  width: z.number().int().positive(), height: z.number().int().positive(), brightness: z.number().min(0).max(255), sharpness: z.number().min(0),
  greenRatio: z.number().min(0).max(1), yellowRatio: z.number().min(0).max(1), brownRatio: z.number().min(0).max(1), darkSpotRatio: z.number().min(0).max(1), plantCoverage: z.number().min(0).max(1),
});
const schema = z.object({
  farmId: z.string(),
  zoneId: z.string(),
  crop: z.enum(CROP_NAMES as [string, ...string[]]),
  notes: z.string().max(500).optional(),
  // compressed JPEG/WebP data URL (validated type + size)
  image: z.string().max(400_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Only JPEG, PNG or WebP images are accepted"),
  features,
});

export const POST = route(async (req, { user }) => {
  const b = await body(req, schema);
  const farm = farmFor(user, b.farmId, true);
  if (!db().farm_zones.some((z) => z.id === b.zoneId && z.farmId === farm.id)) throw new HttpError(404, "not_found", "Zone not found on this farm");
  const result = await classify(b.features, b.crop, b.image);
  const scan: Scan = { id: id("s_"), userId: user.id, farmId: farm.id, zoneId: b.zoneId, crop: b.crop, notes: b.notes, thumbnail: b.image, features: b.features, result, createdAt: now() };
  mutate((d) => d.crop_scans.push(scan));
  audit(user.id, "ai.scan", { scanId: scan.id, status: result.status, category: result.category });
  return ok({ scan }, 201);
}, { roles: ["farmer", "manager", "admin"] });
