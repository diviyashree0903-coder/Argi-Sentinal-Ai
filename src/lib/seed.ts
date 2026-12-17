import bcrypt from "bcryptjs";
import type { DB, Farm, LatLng, SatelliteObservation, Scan, SensorReading, User, Zone } from "./types";

/** Deterministic PRNG so the demo looks the same on every reset. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const DAY = 86400000;
const iso = (t: number) => new Date(t).toISOString();

export const DEMO_PASSWORD = "Demo@1234";
export const DEMO_USERS = {
  farmer: { id: "u_demo_farmer", email: "farmer@demo.agrisentinel.ai", name: "Lakshmi R. (demo farmer)" },
  expert: { id: "u_demo_expert", email: "expert@demo.agrisentinel.ai", name: "Dr. Arun K. (demo expert)" },
  manager: { id: "u_demo_manager", email: "manager@demo.agrisentinel.ai", name: "Priya S. (demo manager)" },
  admin: { id: "u_demo_admin", email: "admin@demo.agrisentinel.ai", name: "Demo Admin" },
} as const;

export const DEMO_FARM_ID = "f_demo_greenvalley";

export const defaultPrefs = { diseaseAlerts: true, weatherAlerts: true, irrigationReminders: true, nutrientMonitoring: true, lowBandwidth: false };

/** Simulated Sentinel-2-like history (5-day revisit) for a zone profile. */
export function simulateSatellite(profile: Zone["profile"], seed: number, trend: { ndvi: number; ndre: number; ndmi: number }): SatelliteObservation[] {
  const r = rng(seed);
  const out: SatelliteObservation[] = [];
  const today = Date.now();
  for (let k = 11; k >= 0; k--) {
    const t = today - k * 5 * DAY;
    const cloud = Math.round(r() < 0.18 ? 65 + r() * 30 : r() * 35);
    const f = (11 - k) / 11; // 0..1 progression toward present
    const noise = () => (r() - 0.5) * 0.03;
    const val = (base: number, delta: number) => Math.round((base - delta * (1 - f) + noise()) * 100) / 100;
    const clear = cloud < 60;
    out.push({
      date: iso(t).slice(0, 10),
      ndvi: clear ? val(profile.ndvi, trend.ndvi) : null,
      ndre: clear ? val(profile.ndre, trend.ndre) : null,
      ndmi: clear ? val(profile.ndmi, trend.ndmi) : null,
      cloud,
      source: "simulated",
    });
  }
  // guarantee the latest observation is clear so the demo always has a current layer
  const last = out[out.length - 1];
  if (last.ndvi == null) {
    last.cloud = 12;
    last.ndvi = profile.ndvi;
    last.ndre = profile.ndre;
    last.ndmi = profile.ndmi;
  }
  return out;
}

/** Split a rectangular-ish boundary into a 2×2 grid of zones. */
export function quadrants(b: { s: number; n: number; w: number; e: number }): LatLng[][] {
  const mlat = (b.s + b.n) / 2;
  const mlng = (b.w + b.e) / 2;
  const box = (s: number, n: number, w: number, e: number): LatLng[] => [[n, w], [n, e], [s, e], [s, w]];
  return [box(mlat, b.n, b.w, mlng), box(mlat, b.n, mlng, b.e), box(b.s, mlat, b.w, mlng), box(b.s, mlat, mlng, b.e)];
}

function leafSvg(fill: string, spots: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e9eedd"/><path d="M60 10 C100 30 105 80 60 110 C15 80 20 30 60 10Z" fill="${fill}"/><path d="M60 15 L60 108" stroke="#2f5a1f" stroke-width="2"/>${spots}</svg>`;
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

export function buildSeed(): DB {
  const now = Date.now();
  const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
  const mkUser = (key: keyof typeof DEMO_USERS, role: User["role"]): User => ({
    id: DEMO_USERS[key].id,
    name: DEMO_USERS[key].name,
    email: DEMO_USERS[key].email,
    mobile: "",
    passwordHash: hash,
    role,
    language: "en",
    state: "Tamil Nadu",
    district: "Coimbatore",
    demo: true,
    onboarded: true,
    emailVerified: true,
    preferences: { ...defaultPrefs },
    createdAt: iso(now - 60 * DAY),
  });
  const users = [mkUser("farmer", "farmer"), mkUser("expert", "expert"), mkUser("manager", "manager"), mkUser("admin", "admin")];

  const bounds = { s: 11.198, n: 11.2, w: 77.019, e: 77.0211 };
  const farm: Farm = {
    id: DEMO_FARM_ID,
    ownerId: DEMO_USERS.farmer.id,
    name: "Green Valley Farm",
    place: "Coimbatore district, Tamil Nadu (demo location)",
    location: { lat: 11.199, lng: 77.02005 },
    sizeAcres: 12.5,
    unit: "acres",
    irrigation: "Drip",
    soilType: "Red loam",
    boundary: [[bounds.n, bounds.w], [bounds.n, bounds.e], [bounds.s, bounds.e], [bounds.s, bounds.w]],
    demo: true,
    scenario: { moisture: 0, temp: 0, disease: 0, offline: false, rain: 0, recovery: 0 },
    createdAt: iso(now - 60 * DAY),
  };

  const q = quadrants(bounds);
  const zoneDefs: Omit<Zone, "satellite">[] = [
    { id: "z_demo_a", farmId: farm.id, name: "Zone A", crop: "Tomato", variety: "PKM-1", sowingDate: iso(now - 70 * DAY).slice(0, 10), harvestDate: iso(now + 35 * DAY).slice(0, 10), stage: "Fruiting / grain fill", polygon: q[0], profile: { moisture: 36, airTemp: 28, humidity: 66, ph: 6.5, ec: 0.9, ndvi: 0.72, ndre: 0.38, ndmi: 0.31 } },
    { id: "z_demo_b", farmId: farm.id, name: "Zone B", crop: "Rice", variety: "CO 51", sowingDate: iso(now - 55 * DAY).slice(0, 10), harvestDate: iso(now + 50 * DAY).slice(0, 10), stage: "Panicle initiation", polygon: q[1], profile: { moisture: 62, airTemp: 27, humidity: 88, ph: 6.4, ec: 1.1, ndvi: 0.66, ndre: 0.33, ndmi: 0.36 } },
    { id: "z_demo_c", farmId: farm.id, name: "Zone C", crop: "Maize", variety: "CO 8", sowingDate: iso(now - 45 * DAY).slice(0, 10), harvestDate: iso(now + 55 * DAY).slice(0, 10), stage: "Vegetative", polygon: q[2], profile: { moisture: 31, airTemp: 29, humidity: 62, ph: 7.6, ec: 0.6, ndvi: 0.58, ndre: 0.21, ndmi: 0.24 } },
    { id: "z_demo_d", farmId: farm.id, name: "Zone D", crop: "Chilli", variety: "K 2", sowingDate: iso(now - 80 * DAY).slice(0, 10), harvestDate: iso(now + 30 * DAY).slice(0, 10), stage: "Flowering", polygon: q[3], profile: { moisture: 17, airTemp: 31, humidity: 52, ph: 6.6, ec: 0.8, ndvi: 0.49, ndre: 0.27, ndmi: 0.06 } },
  ];
  const trends = [
    { ndvi: -0.05, ndre: -0.02, ndmi: -0.02 },
    { ndvi: -0.1, ndre: -0.05, ndmi: -0.04 },
    { ndvi: 0.04, ndre: 0.08, ndmi: 0 },
    { ndvi: 0.16, ndre: 0.05, ndmi: 0.18 },
  ];
  const farm_zones: Zone[] = zoneDefs.map((z, k) => ({ ...z, satellite: simulateSatellite(z.profile, 101 + k * 17, trends[k]) }));

  const sensor_devices = farm_zones.map((z, k) => ({
    id: `d_demo_${k}`,
    farmId: farm.id,
    zoneId: z.id,
    name: `ESP32 soil node ${String.fromCharCode(65 + k)}`,
    hardware: "ESP32 + capacitive soil moisture v2 + DS18B20 + DHT22",
    apiKeyHash: "",
    virtual: true,
    battery: 92 - k * 9,
    calibration: { calibratedAt: iso(now - 20 * DAY).slice(0, 10), method: "Two-point (dry/saturated) gravimetric calibration — demo metadata" },
    thresholds: { moistureMin: [28, 45, 25, 28][k], moistureMax: [45, 70, 40, 42][k], tempMax: 35 },
    createdAt: iso(now - 30 * DAY),
  }));

  const r = rng(7);
  const sensor_readings: SensorReading[] = [];
  for (const [k, z] of farm_zones.entries()) {
    for (let hBack = 47; hBack >= 0; hBack--) {
      const ts = now - hBack * 3600000;
      const hour = new Date(ts).getHours();
      const diurnal = Math.sin(((hour - 8) / 24) * Math.PI * 2);
      const drift = k === 3 ? hBack * 0.12 : 0; // zone D drying out over 48 h
      sensor_readings.push({
        id: `r_seed_${k}_${hBack}`,
        deviceId: `d_demo_${k}`,
        zoneId: z.id,
        ts: iso(ts),
        soilMoisture: Math.round((z.profile.moisture + drift + (r() - 0.5) * 2) * 10) / 10,
        soilTemp: Math.round((z.profile.airTemp - 3 + diurnal * 2) * 10) / 10,
        airTemp: Math.round((z.profile.airTemp + diurnal * 4 + (r() - 0.5)) * 10) / 10,
        humidity: Math.round(Math.min(98, z.profile.humidity - diurnal * 10 + (r() - 0.5) * 4)),
        ph: Math.round((z.profile.ph + (r() - 0.5) * 0.1) * 100) / 100,
        ec: Math.round((z.profile.ec + (r() - 0.5) * 0.05) * 100) / 100,
        rainfall: 0,
        battery: 92 - k * 9,
        origin: "simulated",
      });
    }
  }

  const scans: Scan[] = [
    {
      id: "s_demo_1",
      userId: DEMO_USERS.farmer.id,
      farmId: farm.id,
      zoneId: "z_demo_b",
      crop: "Rice",
      notes: "Small brown spots on a few lower leaves near the channel.",
      thumbnail: leafSvg("#6f9b3a", '<circle cx="50" cy="50" r="5" fill="#7a4b1e"/><circle cx="70" cy="70" r="4" fill="#7a4b1e"/><circle cx="55" cy="80" r="3" fill="#7a4b1e"/>'),
      features: { width: 1024, height: 768, brightness: 128, sharpness: 220, greenRatio: 0.58, yellowRatio: 0.08, brownRatio: 0.06, darkSpotRatio: 0.04, plantCoverage: 0.72 },
      result: {
        status: "ok", modelVersion: "leaf-heuristic-0.3 (demo)", modelKind: "heuristic-demo", category: "Lesion pattern: possible fungal leaf spot", stressType: "disease", confidence: 0.58, severity: "low",
        symptoms: ["Scattered brown necrotic spots", "Small areas of yellowing around lesions"],
        possibleCauses: ["Fungal leaf spot under humid conditions", "Bacterial infection", "Mechanical or nutrient-related damage"],
        alternatives: [{ name: "Brown spot", note: "Oval brown spots with yellow halo" }, { name: "Rice blast", note: "Diamond-shaped lesions with grey centres" }],
        nextSteps: ["Inspect 10–20 plants across Zone B", "Upload close-ups of both leaf surfaces", "Request expert review"],
        prevention: ["Avoid excess nitrogen", "Maintain field sanitation", "Use resistant varieties next season"],
        qualityIssues: [],
      },
      review: { expertId: DEMO_USERS.expert.id, expertName: DEMO_USERS.expert.name, status: "corrected", diagnosis: "Brown spot (suspected)", note: "Pattern consistent with brown spot. Check potassium status with a soil test; remove heavily affected leaves. Re-scan in 5 days.", at: iso(now - 2 * DAY) },
      createdAt: iso(now - 3 * DAY),
    },
    {
      id: "s_demo_2",
      userId: DEMO_USERS.farmer.id,
      farmId: farm.id,
      zoneId: "z_demo_a",
      crop: "Tomato",
      notes: "Routine check.",
      thumbnail: leafSvg("#4c8a2a", ""),
      features: { width: 1200, height: 900, brightness: 132, sharpness: 300, greenRatio: 0.78, yellowRatio: 0.02, brownRatio: 0.01, darkSpotRatio: 0.01, plantCoverage: 0.8 },
      result: {
        status: "ok", modelVersion: "leaf-heuristic-0.3 (demo)", modelKind: "heuristic-demo", category: "No visible symptoms detected", stressType: "healthy", confidence: 0.62, severity: "none",
        symptoms: ["Uniform green colour", "No visible lesions"], possibleCauses: [], alternatives: [], nextSteps: ["Continue routine monitoring"], prevention: ["Stake plants to improve airflow"], qualityIssues: [],
      },
      createdAt: iso(now - 6 * DAY),
    },
  ];

  const recommendations: DB["recommendations"] = [
    { id: "rec_demo_hist1", farmId: farm.id, zoneId: "z_demo_c", title: "Request soil test for Zone C", detail: "Suspected nutrient limitation. Base fertilizer decisions on soil-test results.", category: "nutrient", priority: "medium", cost: "low", source: "engine", status: "done", createdAt: iso(now - 12 * DAY), completedAt: iso(now - 9 * DAY), recoveryNote: "Soil test: low nitrogen, high pH (7.6). Extension officer advised split application.", key: "z_demo_c:nutrient-test:hist" },
    { id: "rec_demo_hist2", farmId: farm.id, zoneId: "z_demo_b", title: "Remove affected leaves in Zone B", detail: "Remove and destroy leaves with lesions; avoid evening irrigation.", category: "disease", priority: "medium", cost: "none", source: "expert", status: "open", createdAt: iso(now - 2 * DAY), key: "z_demo_b:expert:hist" },
  ];

  const interventions: DB["interventions"] = [
    { id: "iv_demo_1", farmId: farm.id, zoneId: "z_demo_d", action: "Drip irrigation – Zone D only", type: "irrigation", waterLitres: 4200, areaShare: 0.25, at: iso(now - 8 * DAY), healthBefore: 61, healthAfter: 68 },
    { id: "iv_demo_2", farmId: farm.id, zoneId: "z_demo_a", action: "Drip irrigation – Zone A", type: "irrigation", waterLitres: 3800, areaShare: 0.25, at: iso(now - 5 * DAY) },
    { id: "iv_demo_3", farmId: farm.id, zoneId: "z_demo_c", action: "Soil sample sent to lab", type: "soil-test", areaShare: 0.25, at: iso(now - 9 * DAY) },
    { id: "iv_demo_4", farmId: farm.id, zoneId: "z_demo_b", action: "Removed infected lower leaves (spot treatment, no spray)", type: "treatment", chemicalUsed: "None", areaShare: 0.05, at: iso(now - 2 * DAY), healthBefore: 66 },
  ];

  const consultations: DB["consultations"] = [
    {
      id: "c_demo_1", farmerId: DEMO_USERS.farmer.id, farmId: farm.id, zoneId: "z_demo_b", scanId: "s_demo_1", expertId: DEMO_USERS.expert.id, subject: "Brown spots on rice leaves – Zone B", status: "in_review",
      messages: [
        { from: DEMO_USERS.farmer.id, fromName: DEMO_USERS.farmer.name, role: "farmer", text: "Spots appeared after three humid days. Should I spray?", at: iso(now - 3 * DAY) },
        { from: DEMO_USERS.expert.id, fromName: DEMO_USERS.expert.name, role: "expert", text: "Don't spray yet. Remove the worst leaves, avoid excess nitrogen, and re-scan in 5 days. I've marked the scan as suspected brown spot.", at: iso(now - 2 * DAY) },
      ],
      createdAt: iso(now - 3 * DAY),
    },
  ];

  const notifications: DB["notifications"] = [
    { id: "n_demo_1", userId: DEMO_USERS.farmer.id, category: "expert", title: "Expert reviewed your Zone B scan", body: "Dr. Arun K. marked it as suspected brown spot and added guidance.", read: false, createdAt: iso(now - 2 * DAY) },
    { id: "n_demo_2", userId: DEMO_USERS.farmer.id, category: "moisture", title: "Zone D soil moisture is low", body: "Average reading 17% vs 28% minimum for chilli. Verify before irrigating.", read: false, createdAt: iso(now - 4 * 3600000) },
  ];

  return {
    version: 1,
    users,
    refresh_tokens: [],
    reset_tokens: [],
    farms: [farm],
    farm_zones,
    sensor_devices,
    sensor_readings,
    crop_scans: scans,
    recommendations,
    interventions,
    consultations,
    notifications,
    chat_sessions: [],
    audit_logs: [],
    contact_messages: [],
  };
}
