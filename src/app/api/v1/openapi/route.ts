import { NextResponse } from "next/server";

type Op = [method: string, path: string, summary: string, tag: string, auth?: boolean];
const ops: Op[] = [
  ["post", "/auth/register", "Register a new account", "Auth", false],
  ["post", "/auth/login", "Sign in with email/mobile and password", "Auth", false],
  ["post", "/auth/refresh", "Rotate refresh token (cookie)", "Auth", false],
  ["post", "/auth/logout", "Revoke refresh token and clear cookies", "Auth"],
  ["post", "/auth/forgot-password", "Request a password reset link", "Auth", false],
  ["post", "/auth/reset-password", "Reset password with token", "Auth", false],
  ["post", "/auth/verify-email", "Send email verification link", "Auth"],
  ["get", "/auth/me", "Current user", "Auth"],
  ["patch", "/auth/me", "Update profile and preferences", "Auth"],
  ["get", "/farms", "List accessible farms", "Farms"],
  ["post", "/farms", "Create farm with boundary and zones", "Farms"],
  ["get", "/farms/{id}", "Get farm", "Farms"],
  ["patch", "/farms/{id}", "Update farm", "Farms"],
  ["delete", "/farms/{id}", "Delete farm", "Farms"],
  ["post", "/farms/{id}/zones", "Add monitoring zone", "Farms"],
  ["patch", "/farms/{id}/zones", "Update zone", "Farms"],
  ["get", "/farms/{id}/intel", "Live zone assessments, weather and alerts", "Farms"],
  ["get", "/farms/{id}/geojson", "Export farm + zones as GeoJSON", "Farms"],
  ["post", "/ai/scan", "Submit a leaf image for analysis", "AI"],
  ["get", "/ai/scans", "List scans", "AI"],
  ["get", "/ai/scans/{id}", "Scan detail with zone history", "AI"],
  ["patch", "/ai/scans/{id}", "Expert review (approve/correct)", "AI"],
  ["post", "/ai/stress-assessment", "Run fusion engine (manual inputs or farm)", "AI"],
  ["get", "/ai/risk-prediction", "7-day outbreak risk estimates per zone", "AI"],
  ["post", "/ai/chat", "Ask the farm assistant", "AI"],
  ["get", "/satellite/{farmId}", "Vegetation index time series", "Monitoring"],
  ["get", "/sensors", "List devices with status", "Monitoring"],
  ["post", "/sensors", "Register a device (returns device key)", "Monitoring"],
  ["post", "/sensors/readings", "Device ingestion (x-device-id / x-device-key headers)", "Monitoring", false],
  ["get", "/sensors/{id}/readings", "Device reading history", "Monitoring"],
  ["get", "/weather/{farmId}", "Forecast with farming insights", "Monitoring"],
  ["get", "/recommendations", "List recommendations", "Actions"],
  ["patch", "/recommendations/{id}", "Mark done / dismiss, record recovery", "Actions"],
  ["get", "/interventions", "Intervention log", "Actions"],
  ["post", "/interventions", "Log an intervention", "Actions"],
  ["get", "/consultations", "List consultations", "Experts"],
  ["post", "/consultations", "Request expert consultation", "Experts"],
  ["patch", "/consultations/{id}", "Reply, assign, schedule, resolve", "Experts"],
  ["get", "/notifications", "List notifications", "Notifications"],
  ["patch", "/notifications", "Mark notifications read", "Notifications"],
  ["get", "/reports/{type}", "CSV report (zone-health, sensors, irrigation, interventions, scans, consultations, recommendations)", "Reports"],
  ["get", "/sustainability", "Sustainability estimates with assumptions", "Reports"],
  ["get", "/admin/users", "Search users (paginated)", "Admin"],
  ["patch", "/admin/users", "Change role / disable user", "Admin"],
  ["get", "/admin/audit", "Audit logs", "Admin"],
  ["get", "/admin/stats", "System, model and integration status", "Admin"],
  ["post", "/demo/scenario", "Apply a demo scenario", "Demo"],
  ["post", "/demo/reset", "Reset demo tenant data", "Demo"],
  ["post", "/contact", "Contact form", "Public", false],
];

export function GET() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const [m, p, summary, tag, auth = true] of ops) {
    paths[p] ??= {};
    paths[p][m] = {
      summary,
      tags: [tag],
      security: auth ? [{ cookieAuth: [] }] : [],
      responses: { "200": { description: "OK", content: { "application/json": { schema: { $ref: "#/components/schemas/Ok" } } } }, "4XX": { description: "Error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } } },
    };
  }
  return NextResponse.json({
    openapi: "3.1.0",
    info: { title: "AgriSentinel AI API", version: "1.0.0", description: "Versioned REST API. All responses use { ok, data } or { ok:false, error:{ code, message, details } }." },
    servers: [{ url: "/api/v1" }],
    components: {
      securitySchemes: { cookieAuth: { type: "apiKey", in: "cookie", name: "as_access" } },
      schemas: {
        Ok: { type: "object", properties: { ok: { const: true }, data: {} } },
        Error: { type: "object", properties: { ok: { const: false }, error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" }, details: {} } } } },
      },
    },
    paths,
  });
}
