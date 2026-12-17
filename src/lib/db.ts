import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DB } from "./types";
import { buildSeed } from "./seed";

/**
 * MVP persistence adapter: a single JSON document on disk, cached in memory.
 * Collections mirror the MongoDB collection names in the spec, so this module
 * can be replaced by a Mongoose implementation without touching route code.
 */
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "db.json");
const DB_VERSION = 1;

type G = typeof globalThis & { __agriDb?: DB; __agriMtime?: number };
const g = globalThis as G;

const mtime = () => {
  try {
    return fs.statSync(FILE).mtimeMs;
  } catch {
    return -1;
  }
};

function load(): DB {
  // Route bundles may hold separate module instances; revalidate the cache against the file on disk.
  const m = mtime();
  if (g.__agriDb && g.__agriMtime === m) return g.__agriDb;
  try {
    const raw = fs.readFileSync(FILE, "utf8");
    const parsed = JSON.parse(raw) as DB;
    if (parsed.version === DB_VERSION) {
      g.__agriDb = parsed;
      g.__agriMtime = m;
      return parsed;
    }
  } catch {
    // fall through to seed
  }
  const seeded = buildSeed();
  g.__agriDb = seeded;
  persist(seeded);
  return seeded;
}

function persist(db: DB) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, FILE);
  g.__agriDb = db;
  g.__agriMtime = mtime();
}

export function db(): DB {
  return load();
}

/** Run a mutation and persist the result. */
export function mutate<T>(fn: (d: DB) => T): T {
  const d = load();
  const out = fn(d);
  // keep time-series collections bounded in the MVP store
  if (d.sensor_readings.length > 20000) d.sensor_readings = d.sensor_readings.slice(-15000);
  if (d.audit_logs.length > 5000) d.audit_logs = d.audit_logs.slice(-4000);
  persist(d);
  return out;
}

/** Replace all demo data with a fresh seed, keeping real users' data intact. */
export function resetDemo() {
  mutate((d) => {
    const fresh = buildSeed();
    const demoUserIds = new Set(d.users.filter((u) => u.demo).map((u) => u.id));
    const demoFarmIds = new Set(d.farms.filter((f) => f.demo).map((f) => f.id));
    d.users = [...d.users.filter((u) => !u.demo), ...fresh.users];
    d.farms = [...d.farms.filter((f) => !f.demo), ...fresh.farms];
    const keepByFarm = <T extends { farmId: string }>(arr: T[], seed: T[]) => [...arr.filter((x) => !demoFarmIds.has(x.farmId)), ...seed];
    d.farm_zones = keepByFarm(d.farm_zones, fresh.farm_zones);
    d.sensor_devices = keepByFarm(d.sensor_devices, fresh.sensor_devices);
    d.crop_scans = keepByFarm(d.crop_scans, fresh.crop_scans);
    d.recommendations = keepByFarm(d.recommendations, fresh.recommendations);
    d.interventions = keepByFarm(d.interventions, fresh.interventions);
    d.consultations = keepByFarm(d.consultations, fresh.consultations);
    d.chat_sessions = keepByFarm(d.chat_sessions, []);
    const zoneIds = new Set(fresh.farm_zones.map((z) => z.id));
    d.sensor_readings = [...d.sensor_readings.filter((r) => !zoneIds.has(r.zoneId)), ...fresh.sensor_readings];
    d.notifications = [...d.notifications.filter((n) => !demoUserIds.has(n.userId)), ...fresh.notifications];
  });
}

export const id = (prefix = "") => prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
export const now = () => new Date().toISOString();
export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
