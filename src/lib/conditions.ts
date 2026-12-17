import "server-only";
import { db, id, mutate, now } from "./db";
import { ruleEngine, type Assessment, type Origin, type Signal, type ZoneInputs } from "./engine";
import { crop } from "./knowledge";
import type { Farm, SatelliteObservation, SensorDevice, SensorReading, StressType, Zone } from "./types";
import { getWeather, type Weather } from "./weather";

const MIN = 60000;

/** Latest reading per device, generating virtual-sensor readings at most once a minute. */
export function tickSensors(farm: Farm) {
  const d = db();
  const devices = d.sensor_devices.filter((x) => x.farmId === farm.id && x.virtual);
  if (farm.scenario.offline || devices.length === 0) return;
  const fresh: SensorReading[] = [];
  for (const dev of devices) {
    const zone = d.farm_zones.find((z) => z.id === dev.zoneId);
    if (!zone) continue;
    const last = latestReading(dev.id);
    if (last && Date.now() - new Date(last.ts).getTime() < MIN) continue;
    fresh.push(simulateReading(farm, zone, dev, last));
  }
  if (fresh.length) mutate((x) => x.sensor_readings.push(...fresh));
}

function simulateReading(farm: Farm, zone: Zone, dev: SensorDevice, last?: SensorReading): SensorReading {
  const sc = farm.scenario;
  const p = crop(zone.crop);
  const hour = new Date().getHours();
  const di = Math.sin(((hour - 8) / 24) * Math.PI * 2);
  const band = (p.moisture[0] + p.moisture[1]) / 2;
  let targetM = zone.profile.moisture + sc.moisture + sc.rain * 0.5;
  targetM += (band - targetM) * sc.recovery * 0.9;
  const targetT = zone.profile.airTemp + sc.temp + di * 3;
  const targetH = Math.min(98, zone.profile.humidity + sc.disease * 12 + sc.rain * 0.6 - di * 8 - sc.temp * 1.5);
  const step = (prev: number | undefined, target: number, k = 0.5, noise = 1) => {
    const base = prev ?? target;
    return base + (target - base) * k + (Math.random() - 0.5) * noise;
  };
  const round = (v: number, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
  return {
    id: id("r_"),
    deviceId: dev.id,
    zoneId: zone.id,
    ts: now(),
    soilMoisture: round(Math.max(3, Math.min(85, step(last?.soilMoisture, targetM, 0.6, 1.2)))),
    soilTemp: round(step(last?.soilTemp, targetT - 3, 0.5, 0.4)),
    airTemp: round(step(last?.airTemp, targetT, 0.6, 0.6)),
    humidity: Math.round(Math.max(15, step(last?.humidity, targetH, 0.6, 2))),
    ph: round(step(last?.ph, zone.profile.ph, 0.3, 0.05), 2),
    ec: round(step(last?.ec, zone.profile.ec, 0.3, 0.03), 2),
    rainfall: sc.rain > 0 ? round(sc.rain / 24, 2) : 0,
    battery: Math.max(5, Math.round((last?.battery ?? dev.battery) - Math.random() * 0.05)),
    origin: "simulated",
  };
}

export function latestReading(deviceId: string): SensorReading | undefined {
  const rs = db().sensor_readings;
  for (let k = rs.length - 1; k >= 0; k--) if (rs[k].deviceId === deviceId) return rs[k];
  return undefined;
}

export function deviceStatus(farm: Farm, dev: SensorDevice) {
  const last = latestReading(dev.id);
  const ageMin = last ? (Date.now() - new Date(last.ts).getTime()) / MIN : Infinity;
  const online = !(farm.scenario.offline && dev.virtual) && ageMin < 15;
  return { online, last, ageMin: Number.isFinite(ageMin) ? Math.round(ageMin) : null };
}

export function latestClear(sat: SatelliteObservation[]) {
  const clear = sat.filter((o) => o.ndvi != null);
  return { latest: clear[clear.length - 1], previous: clear[clear.length - 2], latestAny: sat[sat.length - 1] };
}

export interface ZoneSnapshot {
  zone: Zone;
  inputs: ZoneInputs;
  device?: { id: string; name: string; online: boolean; battery: number; ageMin: number | null; virtual: boolean };
  reading?: SensorReading;
  satellite: { date?: string; cloud?: number; source?: string; ndvi?: number | null; ndre?: number | null; ndmi?: number | null };
  assessment: Assessment;
}

const sig = (v: number | null | undefined, origin: Origin): Signal | null => (v == null || Number.isNaN(v) ? null : { value: v, origin });

export function snapshotZones(farm: Farm, weather: Weather): ZoneSnapshot[] {
  tickSensors(farm);
  const d = db();
  const zones = d.farm_zones.filter((z) => z.farmId === farm.id);
  const sc = farm.scenario;
  const rain24 = (weather.daily[0]?.rain ?? 0) + sc.rain;

  // First pass without neighbour influence
  const build = (z: Zone, neighbourDisease: boolean): ZoneSnapshot => {
    const dev = d.sensor_devices.find((x) => x.zoneId === z.id);
    const st = dev ? deviceStatus(farm, dev) : null;
    const reading = st?.online ? st.last : undefined;
    const ro: Origin = reading?.origin === "measured" ? "measured" : "simulated";
    const { latest, previous } = latestClear(z.satellite);
    const satOrigin: Origin = latest?.source === "sentinel-2" ? "satellite" : "satellite-demo";
    // Scenario shifts satellite-derived moisture/vigour slightly so the demo reacts
    const ndmiAdj = latest?.ndmi != null ? latest.ndmi + sc.moisture * 0.004 + sc.recovery * 0.08 : null;
    const ndviAdj = latest?.ndvi != null ? latest.ndvi + sc.recovery * 0.05 - sc.disease * 0.04 : null;
    const scan = [...d.crop_scans].reverse().find((s) => s.zoneId === z.id && Date.now() - new Date(s.createdAt).getTime() < 14 * 86400000);
    const inputs: ZoneInputs = {
      zoneId: z.id,
      zoneName: z.name,
      crop: z.crop,
      stage: z.stage,
      soilMoisture: sig(reading?.soilMoisture, ro),
      soilTemp: sig(reading?.soilTemp, ro),
      airTemp: reading ? sig(reading.airTemp, ro) : sig(weather.current.temp + sc.temp, weather.live ? "forecast" : "simulated"),
      humidity: reading ? sig(reading.humidity, ro) : sig(weather.current.humidity, weather.live ? "forecast" : "simulated"),
      ph: sig(reading?.ph, ro),
      ec: sig(reading?.ec, ro),
      rainfall24h: sig(rain24, weather.live && !sc.rain ? "forecast" : "simulated"),
      ndvi: sig(ndviAdj, satOrigin),
      ndre: sig(latest?.ndre, satOrigin),
      ndmi: sig(ndmiAdj, satOrigin),
      ndviChange: latest?.ndvi != null && previous?.ndvi != null ? Math.round((latest.ndvi - previous.ndvi) * 100) / 100 : null,
      scan: scan ? { stressType: scan.review?.status === "approved" || scan.review?.status === "corrected" ? reviewedType(scan.review.diagnosis, scan.result.stressType) : scan.result.stressType, confidence: scan.result.confidence, status: scan.result.status, reviewed: !!scan.review } : null,
      neighbourDisease,
      diseaseBoost: Math.min(1, sc.disease + (z.profile.humidity > 85 ? 0.15 : 0)),
      recovery: sc.recovery,
    };
    return {
      zone: z,
      inputs,
      device: dev && st ? { id: dev.id, name: dev.name, online: st.online, battery: st.last?.battery ?? dev.battery, ageMin: st.ageMin, virtual: dev.virtual } : undefined,
      reading,
      satellite: { date: latest?.date, cloud: latest?.cloud, source: latest?.source, ndvi: ndviAdj, ndre: latest?.ndre, ndmi: ndmiAdj },
      assessment: ruleEngine.assess(inputs),
    };
  };

  const first = zones.map((z) => build(z, false));
  const diseased = new Set(first.filter((s) => s.assessment.signals.disease >= 0.45).map((s) => s.zone.id));
  return zones.map((z, k) => {
    const neighbours = zones.filter((o) => o.id !== z.id && adjacent(o, z));
    const nd = neighbours.some((o) => diseased.has(o.id));
    return nd ? build(z, true) : first[k];
  });
}

function reviewedType(diagnosis: string | undefined, fallback: StressType): StressType {
  if (!diagnosis) return fallback;
  if (/healthy|no disease/i.test(diagnosis)) return "healthy";
  if (/pest|borer|worm|thrip|fly|mite/i.test(diagnosis)) return "pest";
  if (/water|drought|wilt/i.test(diagnosis)) return "water";
  if (/nutrient|deficien|nitrogen|potassium/i.test(diagnosis)) return "nutrient";
  return "disease";
}

function adjacent(a: Zone, b: Zone) {
  const box = (z: Zone) => {
    const la = z.polygon.map((p) => p[0]);
    const ln = z.polygon.map((p) => p[1]);
    return { s: Math.min(...la), n: Math.max(...la), w: Math.min(...ln), e: Math.max(...ln) };
  };
  const A = box(a), B = box(b);
  const eps = 0.00005;
  return A.s <= B.n + eps && B.s <= A.n + eps && A.w <= B.e + eps && B.w <= A.e + eps;
}

export async function farmIntel(farm: Farm) {
  const weather = await getWeather(farm.location.lat, farm.location.lng);
  const zones = snapshotZones(farm, weather);
  const scored = zones.filter((z) => z.assessment.status !== "insufficient");
  const score = scored.length ? Math.round(scored.reduce((a, z) => a + z.assessment.score, 0) / scored.length) : null;
  return { farm, weather, zones, score };
}

/** Persist engine interventions as trackable recommendations and raise notifications (deduplicated). */
export function syncRecommendations(farm: Farm, zones: ZoneSnapshot[]) {
  const d = db();
  const open = new Set(d.recommendations.filter((r) => r.farmId === farm.id && r.status === "open").map((r) => r.key));
  const recentNotif = new Set(d.notifications.filter((n) => n.userId === farm.ownerId && Date.now() - new Date(n.createdAt).getTime() < 6 * 3600000).map((n) => n.key));
  const recs: typeof d.recommendations = [];
  const notes: typeof d.notifications = [];
  for (const z of zones) {
    const a = z.assessment;
    for (const iv of a.interventions) {
      const key = `${z.zone.id}:${iv.key}`;
      if (open.has(key)) continue;
      recs.push({ id: id("rec_"), farmId: farm.id, zoneId: z.zone.id, title: iv.title, detail: iv.detail, category: iv.category, priority: iv.priority, cost: iv.cost, source: "engine", status: "open", createdAt: now(), key });
      open.add(key);
    }
    if (a.status === "critical" || a.status === "high") {
      const key = `${z.zone.id}:${a.status}:${a.stressType}`;
      if (!recentNotif.has(key)) {
        const cat = a.stressType === "water" ? "moisture" : a.stressType === "disease" ? "disease" : a.stressType === "heat" ? "heat" : a.stressType === "pest" ? "pest" : "critical";
        notes.push({ id: id("n_"), userId: farm.ownerId, category: a.status === "critical" ? "critical" : cat, title: `${z.zone.name} — ${a.status === "critical" ? "critical" : "high"} ${labelStress(a.stressType)}`, body: a.interventions[0]?.title ?? "Inspect this zone.", read: false, createdAt: now(), key });
        recentNotif.add(key);
      }
    }
    if (z.device && !z.device.online) {
      const key = `${z.device.id}:offline`;
      if (!recentNotif.has(key)) {
        notes.push({ id: id("n_"), userId: farm.ownerId, category: "sensor", title: `${z.device.name} is offline`, body: `No readings from ${z.zone.name}. Assessments now rely on satellite and weather data only.`, read: false, createdAt: now(), key });
        recentNotif.add(key);
      }
    }
  }
  if (recs.length || notes.length) mutate((x) => {
    x.recommendations.push(...recs);
    x.notifications.push(...notes);
  });
}

export function labelStress(t: string) {
  return (
    { healthy: "healthy", disease: "possible disease stress", pest: "possible pest stress", water: "possible water stress", nutrient: "possible nutrient stress", heat: "heat stress", mixed: "mixed stress", unknown: "unexplained stress" } as Record<string, string>
  )[t] ?? t;
}
