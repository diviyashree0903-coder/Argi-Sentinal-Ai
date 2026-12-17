"use client";
import { useT } from "@/components/i18n";
import { CheckCircle2, CircleHelp, FlaskConical, HeartPulse, Info, RotateCcw, SearchCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Bar, BarChart, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { NeedFarm } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, cx, DataTag, ErrorState, originTag, PageHeader, PriorityBadge, ScoreRing, Select, Skeleton, StatusBadge } from "@/components/ui";
import { api, useApi } from "@/lib/client";
import type { Intel, ZoneIntel } from "@/lib/client-types";
import type { Assessment } from "@/lib/engine";
import { CROP_NAMES } from "@/lib/knowledge";

export default function HealthPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="lime">Explainable AI</Badge>} title={t("page.health.title")} subtitle={t("page.health.subtitle")} />
      <NeedFarm>{(farm) => <Suspense><Body farmId={farm.id} /></Suspense>}</NeedFarm>
      <Simulator />
    </>
  );
}

function Body({ farmId }: { farmId: string }) {
  const sp = useSearchParams();
  const intel = useApi<Intel>(`/api/v1/farms/${farmId}/intel`, { poll: 20000 });
  const [sel, setSel] = useState<string | null>(sp.get("zone"));
  if (intel.error) return <ErrorState message={intel.error} retry={() => intel.reload()} />;
  if (!intel.data) return <Skeleton className="h-96" />;
  const zones = intel.data.zones;
  const z = zones.find((x) => x.id === sel) ?? [...zones].sort((a, b) => a.assessment.score - b.assessment.score)[0];
  if (!z) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <div className="space-y-2">
        {zones.map((x) => (
          <button key={x.id} onClick={() => setSel(x.id)} className={cx("w-full text-left rounded-2xl border p-4 transition", x.id === z.id ? "border-leaf bg-leaf/5" : "border-line bg-card hover:border-leaf/40")}>
            <div className="flex items-center justify-between"><b>{x.name}</b><span className="text-2xl font-semibold tabular-nums">{x.assessment.score}</span></div>
            <div className="text-xs text-muted mt-0.5">{x.crop} · {x.stage}</div>
            <div className="mt-2 flex items-center gap-2"><StatusBadge status={x.assessment.status} /><span className="text-xs text-muted truncate">{x.assessment.label}</span></div>
          </button>
        ))}
      </div>
      <ZoneDetail z={z} />
    </div>
  );
}

function ZoneDetail({ z }: { z: ZoneIntel }) {
  const a = z.assessment;
  const radar = (Object.entries(a.signals) as [string, number][]).map(([k, v]) => ({ k: k[0].toUpperCase() + k.slice(1), v: Math.round(v * 100) }));
  const inputs: [string, { value: number; origin: string } | null | undefined, string][] = [
    ["Soil moisture", z.reading ? { value: z.reading.soilMoisture, origin: z.reading.origin } : null, "%"],
    ["Air temperature", z.reading ? { value: z.reading.airTemp, origin: z.reading.origin } : null, "°C"],
    ["Humidity", z.reading ? { value: z.reading.humidity, origin: z.reading.origin } : null, "%"],
    ["Soil pH", z.reading && !Number.isNaN(z.reading.ph) ? { value: z.reading.ph, origin: z.reading.origin } : null, ""],
    ["NDVI", z.satellite.ndvi != null ? { value: z.satellite.ndvi, origin: z.satellite.source === "sentinel-2" ? "satellite" : "satellite-demo" } : null, ""],
    ["NDRE", z.satellite.ndre != null ? { value: z.satellite.ndre, origin: z.satellite.source === "sentinel-2" ? "satellite" : "satellite-demo" } : null, ""],
    ["NDMI", z.satellite.ndmi != null ? { value: z.satellite.ndmi, origin: z.satellite.source === "sentinel-2" ? "satellite" : "satellite-demo" } : null, ""],
  ];
  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <ScoreRing score={a.status === "insufficient" ? null : a.score} />
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-3xl">{z.name} · {z.crop}</h2><StatusBadge status={a.status} /></div>
            <p className="text-muted">{a.label[0].toUpperCase() + a.label.slice(1)} · stress probability {Math.round(a.probability * 100)}% · confidence <b className="text-fg">{a.confidence.level}</b> ({Math.round(a.confidence.value * 100)}%)</p>
            <div className="flex flex-wrap gap-1.5">{a.simulatedInputs && <DataTag kind="demo" />}<Badge tone="violet">Engine {a.engine}</Badge><Badge>{z.stage}</Badge></div>
          </div>
          <div className="h-44 w-full md:w-56">
            <ResponsiveContainer>
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid stroke="var(--line)" />
                <PolarAngleAxis dataKey="k" tick={{ fontSize: 10, fill: "var(--muted)" }} />
                <Radar dataKey="v" stroke="#22c55e" fill="#22c55e" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Why this assessment?" subtitle="Contributing factors, ranked by weight" icon={<Info className="size-4" />} />
          <div className="p-5 space-y-3">
            {a.factors.length === 0 && <p className="text-sm text-muted">No stress factors detected.</p>}
            {a.factors.map((f) => (
              <div key={f.key + f.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{f.label} <span className="text-muted font-normal">· {f.value}</span></span>
                  <span className="flex items-center gap-1.5">{f.origin !== "derived" && <DataTag kind={originTag(f.origin) as "measured"} />}<Badge tone={f.effect === "raises" ? "orange" : "green"}>{f.effect === "raises" ? `+${Math.round(f.weight * 100)}` : "ok"}</Badge></span>
                </div>
                <div className="h-1.5 rounded-full bg-soft overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-warn to-crit" style={{ width: `${Math.min(100, f.weight * 140)}%` }} /></div>
                <p className="text-xs text-muted">{f.explanation}</p>
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Recommended verification" icon={<SearchCheck className="size-4" />} />
            <ul className="p-5 space-y-2 text-sm">
              {a.verification.length ? a.verification.map((v) => <li key={v} className="flex gap-2"><CheckCircle2 className="size-4 text-leaf shrink-0 mt-0.5" />{v}</li>) : <li className="text-muted">No verification steps needed right now.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Targeted interventions" subtitle="Low-cost, low-input first" icon={<HeartPulse className="size-4" />} />
            <ul className="p-5 space-y-3">
              {a.interventions.map((i) => (
                <li key={i.key} className="rounded-2xl bg-soft p-3.5">
                  <div className="flex items-center gap-2"><PriorityBadge p={i.priority} /><b className="text-sm">{i.title}</b><Badge className="ml-auto">cost: {i.cost}</Badge></div>
                  <p className="text-xs text-muted mt-1.5">{i.detail}</p>
                </li>
              ))}
              {!a.interventions.length && <li className="text-sm text-muted">No interventions needed. Continue routine monitoring.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Data inputs & gaps" icon={<CircleHelp className="size-4" />} />
            <div className="p-5 grid grid-cols-2 gap-2 text-sm">
              {inputs.map(([label, v, unit]) => (
                <div key={label} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                  <span className="text-muted">{label}</span>
                  {v ? <span className="flex items-center gap-1.5 font-medium tabular-nums">{v.value.toFixed(unit ? 0 : 2)}{unit}</span> : <Badge>missing</Badge>}
                </div>
              ))}
              {a.missing.length > 0 && <p className="col-span-2 text-xs text-muted mt-1">Missing: {a.missing.join(", ")}.</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** Interactive stress simulator using the same engine. Illustrative thresholds. */
function Simulator() {
  const [v, setV] = useState({ crop: "Tomato", soilMoisture: 24, ndvi: 0.48, humidity: 82, airTemp: 27, ndre: 0.3, ph: 6.5 });
  const [res, setRes] = useState<Assessment | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      api<{ assessment: Assessment }>("/api/v1/ai/stress-assessment", { body: { mode: "manual", ...v, ndmi: v.soilMoisture < 20 ? 0.08 : 0.25 } }).then((r) => { setRes(r.assessment); setErr(null); }).catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [v]);
  const slider = (k: keyof typeof v, label: string, min: number, max: number, step: number, unit = "") => (
    <div>
      <div className="flex justify-between text-sm"><span>{label}</span><b className="tabular-nums">{v[k]}{unit}</b></div>
      <input type="range" min={min} max={max} step={step} value={v[k] as number} onChange={(e) => setV({ ...v, [k]: +e.target.value })} className="w-full accent-[#22c55e]" />
    </div>
  );
  return (
    <Card className="mt-8">
      <CardHeader title="Crop stress simulator" subtitle="Try the fusion engine with your own values. Illustrative thresholds, not a validated diagnostic model." icon={<FlaskConical className="size-4" />} action={<Button size="sm" variant="ghost" onClick={() => setV({ crop: "Tomato", soilMoisture: 24, ndvi: 0.48, humidity: 82, airTemp: 27, ndre: 0.3, ph: 6.5 })}><RotateCcw className="size-3.5" />Reset simulation</Button>} />
      <div className="p-5 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <Select value={v.crop} onChange={(e) => setV({ ...v, crop: e.target.value })} aria-label="Crop type">{CROP_NAMES.map((c) => <option key={c}>{c}</option>)}</Select>
          {slider("soilMoisture", "Soil moisture", 5, 80, 1, "%")}
          {slider("ndvi", "NDVI vegetation index", 0.1, 0.9, 0.01)}
          {slider("ndre", "NDRE (chlorophyll-related)", 0.1, 0.6, 0.01)}
          {slider("humidity", "Air humidity", 20, 100, 1, "%")}
          {slider("airTemp", "Air temperature", 10, 45, 0.5, "°C")}
          {slider("ph", "Soil pH", 4, 9, 0.1)}
        </div>
        <div>
          {err && <ErrorState message={err} />}
          {res && (
            <div className="rounded-3xl bg-soft p-5 space-y-4">
              <div className="flex items-center justify-between"><h4 className="font-display text-2xl">{v.crop} assessment</h4><StatusBadge status={res.status} /></div>
              <div className="flex items-center gap-4"><ScoreRing score={res.score} size={96} /><div className="text-sm text-muted">Probability {Math.round(res.probability * 100)}% · confidence {res.confidence.level}</div></div>
              <div className="h-32">
                <ResponsiveContainer>
                  <BarChart data={(Object.entries(res.signals) as [string, number][]).map(([k, x]) => ({ k, x: Math.round(x * 100) }))} margin={{ left: -24 }}>
                    <XAxis dataKey="k" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} />
                    <Bar dataKey="x" fill="#22c55e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-1.5 text-sm">
                {res.factors.filter((f) => f.effect === "raises").slice(0, 4).map((f) => <li key={f.key} className="flex justify-between gap-2"><span>{f.label}</span><Badge tone="orange">Flagged</Badge></li>)}
              </ul>
              {res.interventions[0] && <div className="rounded-2xl bg-card p-3 text-sm"><b>Recommended action:</b> {res.interventions.map((i) => i.title).join(". ")}.</div>}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
