import crypto from "node:crypto";
import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, farmFor, farmsFor, HttpError, ok, route } from "@/lib/api";
import { deviceStatus } from "@/lib/conditions";
import { db, id, mutate, now, sha256 } from "@/lib/db";
import type { SensorDevice } from "@/lib/types";

export const GET = route(async (req, { user }) => {
  const farmId = req.nextUrl.searchParams.get("farmId");
  const farms = farmsFor(user).filter((f) => !farmId || f.id === farmId);
  const d = db();
  const devices = farms.flatMap((f) =>
    d.sensor_devices.filter((x) => x.farmId === f.id).map(({ apiKeyHash: _k, ...x }) => {
      void _k;
      const st = deviceStatus(f, x as SensorDevice);
      return { ...x, zoneName: d.farm_zones.find((z) => z.id === x.zoneId)?.name, online: st.online, lastReading: st.last, ageMin: st.ageMin };
    }),
  );
  return ok({ devices });
});

const schema = z.object({
  farmId: z.string(),
  zoneId: z.string(),
  name: z.string().trim().min(2).max(60),
  hardware: z.string().max(120).default("ESP32 + capacitive soil moisture sensor"),
  virtual: z.boolean().default(false),
  thresholds: z.object({ moistureMin: z.number(), moistureMax: z.number(), tempMax: z.number() }).optional(),
});

/** Register a device. Returns a one-time API key for the device to post readings (MQTT bridge or HTTP). */
export const POST = route(async (req, { user }) => {
  const b = await body(req, schema);
  const farm = farmFor(user, b.farmId, true);
  if (!db().farm_zones.some((z) => z.id === b.zoneId && z.farmId === farm.id)) throw new HttpError(404, "not_found", "Zone not found");
  const key = "ask_" + crypto.randomBytes(20).toString("hex");
  const dev: SensorDevice = {
    id: id("d_"), farmId: farm.id, zoneId: b.zoneId, name: b.name, hardware: b.hardware, apiKeyHash: sha256(key), virtual: b.virtual, battery: 100,
    calibration: { calibratedAt: now().slice(0, 10), method: "Factory default – calibrate dry/wet points before field use" },
    thresholds: b.thresholds ?? { moistureMin: 25, moistureMax: 45, tempMax: 35 },
    createdAt: now(),
  };
  mutate((d) => d.sensor_devices.push(dev));
  audit(user.id, "sensor.register", { deviceId: dev.id, virtual: dev.virtual });
  return ok({ device: { ...dev, apiKeyHash: undefined }, apiKey: b.virtual ? undefined : key }, 201);
}, { roles: ["farmer", "manager", "admin"] });

export const DELETE = route(async (req, { user }) => {
  const devId = req.nextUrl.searchParams.get("id") ?? "";
  const dev = db().sensor_devices.find((x) => x.id === devId);
  if (!dev) throw new HttpError(404, "not_found", "Device not found");
  farmFor(user, dev.farmId, true);
  mutate((d) => (d.sensor_devices = d.sensor_devices.filter((x) => x.id !== devId)));
  audit(user.id, "sensor.delete", { deviceId: devId });
  return ok({ deleted: true });
});
