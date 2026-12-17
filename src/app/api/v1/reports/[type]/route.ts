import { NextResponse } from "next/server";
import { farmFor, HttpError, route } from "@/lib/api";
import { farmIntel } from "@/lib/conditions";
import { db } from "@/lib/db";
import { audit } from "@/lib/auth";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // prevent CSV formula injection
  const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const csv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return "no data\n";
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n") + "\n";
};

export const GET = route(async (req, { user, params }) => {
  const farm = farmFor(user, req.nextUrl.searchParams.get("farmId") ?? "");
  const d = db();
  const zname = (id: string) => d.farm_zones.find((z) => z.id === id)?.name ?? id;
  let rows: Record<string, unknown>[] = [];
  switch (params.type) {
    case "zone-health": {
      const intel = await farmIntel(farm);
      rows = intel.zones.map((z) => ({ zone: z.zone.name, crop: z.zone.crop, stage: z.zone.stage, score: z.assessment.score, status: z.assessment.status, stress_type: z.assessment.stressType, probability: z.assessment.probability, confidence: z.assessment.confidence.value, top_factors: z.assessment.factors.slice(0, 3).map((f) => `${f.label}=${f.value}`).join("; "), missing_data: z.assessment.missing.join("; "), simulated_inputs: z.assessment.simulatedInputs, engine: z.assessment.engine, generated_at: new Date().toISOString() }));
      break;
    }
    case "sensors": {
      const devs = new Set(d.sensor_devices.filter((x) => x.farmId === farm.id).map((x) => x.id));
      rows = d.sensor_readings.filter((r) => devs.has(r.deviceId)).slice(-2000).map((r) => ({ ts: r.ts, zone: zname(r.zoneId), device: r.deviceId, soil_moisture_pct: r.soilMoisture, soil_temp_c: r.soilTemp, air_temp_c: r.airTemp, humidity_pct: r.humidity, ph: r.ph, ec_ds_m: r.ec, rainfall_mm: r.rainfall, battery_pct: r.battery, origin: r.origin }));
      break;
    }
    case "interventions":
    case "irrigation":
      rows = d.interventions.filter((i) => i.farmId === farm.id && (params.type === "interventions" || i.type === "irrigation")).map((i) => ({ at: i.at, zone: zname(i.zoneId), action: i.action, type: i.type, water_litres: i.waterLitres ?? "", chemical: i.chemicalUsed ?? "", area_share: i.areaShare ?? "", health_before: i.healthBefore ?? "", health_after: i.healthAfter ?? "" }));
      break;
    case "scans":
      rows = d.crop_scans.filter((s) => s.farmId === farm.id).map((s) => ({ at: s.createdAt, zone: zname(s.zoneId), crop: s.crop, status: s.result.status, category: s.result.category, confidence: s.result.confidence, severity: s.result.severity ?? "", model: s.result.modelVersion, model_kind: s.result.modelKind, expert_review: s.review ? `${s.review.status}: ${s.review.diagnosis ?? ""}` : "not reviewed" }));
      break;
    case "consultations":
      rows = d.consultations.filter((c) => c.farmId === farm.id).map((c) => ({ created: c.createdAt, subject: c.subject, zone: c.zoneId ? zname(c.zoneId) : "", status: c.status, messages: c.messages.length, last_message: c.messages[c.messages.length - 1]?.text ?? "" }));
      break;
    case "recommendations":
      rows = d.recommendations.filter((r) => r.farmId === farm.id).map((r) => ({ created: r.createdAt, zone: zname(r.zoneId), title: r.title, priority: r.priority, category: r.category, source: r.source, status: r.status, completed: r.completedAt ?? "", recovery_note: r.recoveryNote ?? "" }));
      break;
    default:
      throw new HttpError(404, "unknown_report", "Unknown report type");
  }
  audit(user.id, "report.download", { type: params.type, farmId: farm.id });
  return new NextResponse(csv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="agrisentinel-${params.type}-${new Date().toISOString().slice(0, 10)}.csv"` } });
});
