import { redirect } from "next/navigation";
import { canAccessFarm } from "@/lib/api";
import { currentUser } from "@/lib/auth";
import { farmIntel, labelStress } from "@/lib/conditions";
import { db } from "@/lib/db";
import { sustainability } from "@/lib/sustainability";
import { PrintButton } from "./print-button";

export const metadata = { title: "Farm report" };

export default async function Report({ params }: { params: Promise<{ farmId: string }> }) {
  const { farmId } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/report/${farmId}`);
  const farm = db().farms.find((f) => f.id === farmId);
  if (!farm || !canAccessFarm(user, farm)) redirect("/dashboard");
  const intel = await farmIntel(farm);
  const d = db();
  const recs = d.recommendations.filter((r) => r.farmId === farm.id);
  const ivs = d.interventions.filter((i) => i.farmId === farm.id).slice(-10).reverse();
  const scans = d.crop_scans.filter((s) => s.farmId === farm.id).slice(-6).reverse();
  const sus = sustainability(farm.id);
  const zname = (id: string) => d.farm_zones.find((z) => z.id === id)?.name ?? "";
  return (
    <div className="mx-auto max-w-4xl bg-white p-10 text-[#0f1f16] print:p-0 text-sm">
      <style>{`@media print { .no-print { display:none } body { background:#fff } } @page { margin: 16mm }`}</style>
      <div className="no-print mb-6 flex justify-end"><PrintButton /></div>
      <header className="flex items-end justify-between border-b-2 border-[#143d29] pb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#22c55e]">AgriSentinel AI · Weekly farm report</p>
          <h1 className="font-display text-4xl">{farm.name}</h1>
          <p className="text-gray-600">{farm.place} · {farm.sizeAcres} acres · {farm.irrigation} · {farm.soilType}</p>
        </div>
        <div className="text-right"><p className="text-xs text-gray-500">Generated</p><p>{new Date().toLocaleString()}</p><p className="text-xs text-gray-500">for {user.name}</p></div>
      </header>
      {farm.demo && <p className="mt-3 rounded bg-amber-100 px-3 py-2 text-xs">Demo farm: sensor, satellite and weather inputs include simulated demonstration data.</p>}

      <section className="mt-6 grid grid-cols-4 gap-3">
        {[["Farm health score", intel.score != null ? `${intel.score}/100` : "—"], ["Zones", String(intel.zones.length)], ["Open actions", String(recs.filter((r) => r.status === "open").length)], ["Rain next 24 h", `${intel.weather.daily[0].rain.toFixed(1)} mm`]].map(([k, v]) => (
          <div key={k} className="rounded-lg border p-3"><p className="text-xs text-gray-500">{k}</p><p className="text-2xl font-semibold">{v}</p></div>
        ))}
      </section>

      <h2 className="mt-8 text-lg font-semibold">Zone health</h2>
      <table className="mt-2 w-full border-collapse text-xs">
        <thead><tr className="bg-gray-100 text-left"><th className="p-2">Zone</th><th>Crop / stage</th><th>Score</th><th>Status</th><th>Assessment</th><th>Key factors</th><th>Confidence</th></tr></thead>
        <tbody>{intel.zones.map((z) => (
          <tr key={z.zone.id} className="border-b align-top"><td className="p-2 font-medium">{z.zone.name}</td><td>{z.zone.crop}<br />{z.zone.stage}</td><td>{z.assessment.score}</td><td>{z.assessment.status}</td><td>{labelStress(z.assessment.stressType)}</td><td>{z.assessment.factors.filter((f) => f.effect === "raises").slice(0, 3).map((f) => `${f.label} ${f.value}`).join("; ") || "—"}</td><td>{z.assessment.confidence.level}</td></tr>
        ))}</tbody>
      </table>

      <h2 className="mt-8 text-lg font-semibold">Recommended actions</h2>
      <ul className="mt-2 list-disc pl-5 space-y-1">{recs.filter((r) => r.status === "open").slice(0, 10).map((r) => <li key={r.id}><b>[{r.priority}] {zname(r.zoneId)}:</b> {r.title}. {r.detail}</li>)}</ul>

      <h2 className="mt-8 text-lg font-semibold">Recent AI scans</h2>
      <ul className="mt-2 space-y-1">{scans.map((s) => <li key={s.id}>{new Date(s.createdAt).toLocaleDateString()}: {zname(s.zoneId)} ({s.crop}): {s.result.category}, {Math.round(s.result.confidence * 100)}% confidence, {s.review ? `expert ${s.review.status}${s.review.diagnosis ? `: ${s.review.diagnosis}` : ""}` : "not reviewed"}</li>)}</ul>

      <h2 className="mt-8 text-lg font-semibold">Interventions</h2>
      <ul className="mt-2 space-y-1">{ivs.map((i) => <li key={i.id}>{new Date(i.at).toLocaleDateString()}: {zname(i.zoneId)}: {i.action}{i.waterLitres ? ` (${i.waterLitres.toLocaleString()} L)` : ""}{i.chemicalUsed ? `, chemical: ${i.chemicalUsed}` : ""}</li>)}</ul>

      <h2 className="mt-8 text-lg font-semibold">Sustainability (estimates)</h2>
      <p className="mt-2">Recorded water: {(sus.recordedWaterLitres / 1000).toFixed(1)} m³ · estimated savings: {(sus.estimatedWaterSavedLitres / 1000).toFixed(1)} m³ · estimated input cost saving: ₹{sus.estimatedCostSaving.toLocaleString()}</p>
      <ul className="mt-1 list-disc pl-5 text-xs text-gray-600">{sus.assumptions.notes.map((n) => <li key={n}>{n}</li>)}</ul>

      <footer className="mt-10 border-t pt-3 text-[11px] text-gray-500">Assessments are produced by an explainable rule-based engine ({intel.zones[0]?.assessment.engine}) and are decision aids, not agronomic diagnoses. Weather: {intel.weather.source}.</footer>
    </div>
  );
}
