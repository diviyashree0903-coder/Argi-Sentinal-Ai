import { ok, route } from "@/lib/api";
import { db } from "@/lib/db";
import { HEURISTIC_VERSION } from "@/lib/scanner";
import { ruleEngine } from "@/lib/engine";

export const GET = route(async (_req, { user }) => {
  const d = db();
  const farms = d.farms.filter((f) => f.demo === user.demo);
  const fids = new Set(farms.map((f) => f.id));
  const mem = process.memoryUsage();
  return ok({
    counts: {
      users: d.users.filter((u) => u.demo === user.demo).length,
      farmers: d.users.filter((u) => u.demo === user.demo && u.role === "farmer").length,
      experts: d.users.filter((u) => u.demo === user.demo && u.role === "expert").length,
      farms: farms.length,
      zones: d.farm_zones.filter((z) => fids.has(z.farmId)).length,
      sensors: d.sensor_devices.filter((s) => fids.has(s.farmId)).length,
      scans: d.crop_scans.filter((s) => fids.has(s.farmId)).length,
      pendingReviews: d.crop_scans.filter((s) => fids.has(s.farmId) && !s.review).length,
      consultations: d.consultations.filter((c) => fids.has(c.farmId)).length,
      readings: d.sensor_readings.length,
      contactMessages: d.contact_messages.length,
    },
    models: [
      { name: "Leaf symptom classifier", version: HEURISTIC_VERSION, kind: process.env.AI_SERVICE_URL ? "external trained model + heuristic fallback" : "heuristic demo (no trained weights loaded)", status: "active" },
      { name: "Stress fusion engine", version: ruleEngine.version, kind: "explainable rules", status: "active" },
      { name: "Outbreak risk estimator", version: "risk-rules-1.0", kind: "explainable rules", status: "active" },
    ],
    integrations: [
      { name: "Open-Meteo weather", configured: true, note: "No key required" },
      { name: "Copernicus / Sentinel-2", configured: !!process.env.COPERNICUS_CLIENT_ID, note: "Simulated observations used until configured" },
      { name: "Google OAuth", configured: !!process.env.GOOGLE_CLIENT_ID, note: "" },
      { name: "External AI service", configured: !!process.env.AI_SERVICE_URL, note: "AI_SERVICE_URL" },
      { name: "MongoDB Atlas", configured: false, note: "MVP uses JSON datastore adapter" },
    ],
    system: { uptimeSec: Math.round(process.uptime()), rssMb: Math.round(mem.rss / 1e6), node: process.version, env: process.env.NODE_ENV },
  });
}, { roles: ["admin"] });
