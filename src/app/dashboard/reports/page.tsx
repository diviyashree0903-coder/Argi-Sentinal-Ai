"use client";
import { useT } from "@/components/i18n";
import { Download, FileBarChart, FileText, Leaf, Printer } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NeedFarm } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, DataTag, PageHeader, Skeleton, Stat } from "@/components/ui";
import { useApi } from "@/lib/client";

const REPORTS = [
  { type: "zone-health", title: "Daily crop health report", desc: "Zone scores, stress types, drivers and data gaps" },
  { type: "scans", title: "Disease analysis report", desc: "AI scans, confidence and expert reviews" },
  { type: "sensors", title: "Soil monitoring report", desc: "Sensor readings with provenance" },
  { type: "irrigation", title: "Irrigation history", desc: "Water applied per zone" },
  { type: "interventions", title: "Intervention history", desc: "Actions, chemicals and recovery" },
  { type: "consultations", title: "Expert consultation report", desc: "Requests, status and responses" },
  { type: "recommendations", title: "Recommendation tracker", desc: "Open and completed actions" },
];

type Sus = { recordedWaterLitres: number; estimatedWaterSavedLitres: number; targetedTreatmentCoverage: number; treatments: number; chemicalFreeTreatments: number; estimatedCostSaving: number; chemicalLog: { at: string; action: string; chemical: string; areaShare?: number }[]; recovery: { action: string; before: number; after: number }[]; assumptions: { notes: string[] } };

export default function ReportsPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="lime"><FileBarChart className="size-3" />Reports</Badge>} title={t("page.reports.title")} subtitle={t("page.reports.subtitle")} />
      <NeedFarm>{(farm) => <Body farmId={farm.id} />}</NeedFarm>
    </>
  );
}

function Body({ farmId }: { farmId: string }) {
  const sus = useApi<Sus>(`/api/v1/sustainability?farmId=${farmId}`);
  const s = sus.data;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5 bg-forest text-cream border-forest flex flex-col">
          <FileText className="size-6 text-lime" />
          <p className="font-display text-2xl mt-3">Weekly farm report (PDF)</p>
          <p className="text-sm text-cream/70 mt-1 flex-1">Printable summary with zone health, alerts, interventions and sustainability.</p>
          <Button variant="lime" className="mt-4" href={`/report/${farmId}`}><Printer className="size-4" />Open & print</Button>
        </Card>
        {REPORTS.map((r) => (
          <Card key={r.type} className="p-5 flex flex-col">
            <p className="font-semibold">{r.title}</p>
            <p className="text-sm text-muted mt-1 flex-1">{r.desc}</p>
            <a href={`/api/v1/reports/${r.type}?farmId=${farmId}`} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-leaf"><Download className="size-4" />Download CSV</a>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="font-display text-3xl mb-3 flex items-center gap-2"><Leaf className="size-6 text-leaf" />Sustainability dashboard</h2>
        {!s ? <Skeleton className="h-40" /> : (
          <div className="space-y-4">
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Stat label="Recorded water use" value={(s.recordedWaterLitres / 1000).toFixed(1)} unit="m³" tag={<DataTag kind="measured" />} sub="Sum of irrigation logs" />
              <Stat label="Estimated water saved" value={(s.estimatedWaterSavedLitres / 1000).toFixed(1)} unit="m³" tag={<DataTag kind="estimate" />} />
              <Stat label="Targeted treatment coverage" value={s.treatments ? Math.round(s.targetedTreatmentCoverage * 100) : "—"} unit="% of farm" sub={`${s.chemicalFreeTreatments}/${s.treatments} treatments chemical-free`} />
              <Stat label="Estimated input cost saving" value={`₹${s.estimatedCostSaving.toLocaleString()}`} tag={<DataTag kind="estimate" />} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader title="Crop recovery after interventions" subtitle="Zone health score before vs after" />
                <div className="h-56 p-4">
                  {s.recovery.length ? (
                    <ResponsiveContainer>
                      <BarChart data={s.recovery.map((r) => ({ name: r.action.slice(0, 22), Before: r.before, After: r.after }))} margin={{ left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} />
                        <Bar dataKey="Before" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="After" fill="#22c55e" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-sm text-muted">Record health before/after on interventions to see recovery.</p>}
                </div>
              </Card>
              <Card>
                <CardHeader title="Chemical usage log" />
                <div className="p-4 space-y-2 text-sm">
                  {s.chemicalLog.length === 0 && <p className="text-muted">No treatments logged.</p>}
                  {s.chemicalLog.map((c, k) => <div key={k} className="flex justify-between gap-3 border-b border-line pb-2"><span>{c.action}</span><span className="text-muted text-right">{c.chemical} · {Math.round((c.areaShare ?? 1) * 100)}% area</span></div>)}
                </div>
              </Card>
            </div>
            <Card className="p-5">
              <p className="font-semibold text-sm mb-2">Calculation assumptions</p>
              <ul className="text-sm text-muted space-y-1 list-disc pl-5">{s.assumptions.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
