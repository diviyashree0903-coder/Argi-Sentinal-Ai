import { z } from "zod";
import { fail, ipOf, ok, publicRoute, body } from "@/lib/api";
import { db, id, mutate, now, sha256 } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

const schema = z.object({
  soilMoisture: z.number().min(0).max(100),
  soilTemp: z.number().min(-20).max(80).optional(),
  airTemp: z.number().min(-30).max(60).optional(),
  humidity: z.number().min(0).max(100).optional(),
  ph: z.number().min(0).max(14).optional(),
  ec: z.number().min(0).max(20).optional(),
  rainfall: z.number().min(0).max(500).optional(),
  battery: z.number().min(0).max(100).optional(),
  ts: z.string().datetime().optional(),
});

/**
 * Device ingestion endpoint (ESP32 over HTTPS, or an MQTT→HTTP bridge).
 * Auth: header `x-device-id` + `x-device-key` (issued at registration).
 */
export const POST = publicRoute(async (req) => {
  const devId = req.headers.get("x-device-id") ?? "";
  const key = req.headers.get("x-device-key") ?? "";
  const rl = rateLimit("ingest:" + devId + ipOf(req), 120, 60000);
  if (!rl.ok) return fail(429, "rate_limited", "Too many readings");
  const dev = db().sensor_devices.find((d) => d.id === devId);
  if (!dev || !dev.apiKeyHash || dev.apiKeyHash !== sha256(key)) return fail(401, "invalid_device", "Unknown device or bad key");
  const b = await body(req, schema);
  const reading = {
    id: id("r_"), deviceId: dev.id, zoneId: dev.zoneId, ts: b.ts ?? now(), soilMoisture: b.soilMoisture, soilTemp: b.soilTemp ?? NaN, airTemp: b.airTemp ?? NaN, humidity: b.humidity ?? NaN,
    ph: b.ph ?? NaN, ec: b.ec ?? NaN, rainfall: b.rainfall ?? 0, battery: b.battery ?? dev.battery, origin: "measured" as const,
  };
  mutate((d) => d.sensor_readings.push(reading));
  return ok({ accepted: true, id: reading.id }, 201);
});
