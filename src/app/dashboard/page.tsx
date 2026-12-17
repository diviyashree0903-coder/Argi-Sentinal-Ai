"use client";
import { useT } from "@/components/i18n";
import { AlertTriangle, ArrowRight, CalendarClock, CloudRain, Droplets, Layers, MapPinned, ScanLine, Thermometer, Tractor } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NeedFarm, useApp, type FarmWithZones } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, DataTag, Empty, ErrorState, originTag, PageHeader, PriorityBadge, ScoreRing, Select, Skeleton, Stat, STATUS, StatusBadge } from "@/components/ui";
import { ago, fmtDate, useApi } from "@/lib/client";
import type { Intel } from "@/lib/client-types";
import type { Recommendation } from "@/lib/types";

const FarmMap = dynamic(() => import("@/components/farm-map"), { ssr: false, loading: () => <Skeleton className="h-[380px]" /> });

export default function Overview() {
  const { user } = useApp();
  const { t } = useT();
  return (
    <>
      <PageHeader
        eyebrow={<Badge tone="lime">{t("page.overview.eyebrow")}</Badge>}
        title={`${t(`page.overview.greeting.${greeting()}`)}, ${user?.name?.split(" ")[0] ?? ""}`}
        subtitle={t("page.overview.subtitle")}
        actions={<><Button href="/dashboard/scanner" variant="lime"><ScanLine className="size-4" />{t("page.overview.newScan")}</Button><Button href="/dashboard/satellite" variant="secondary"><MapPinned className="size-4" />{t("page.overview.openMap")}</Button></>}
      />
      <NeedFarm>{(farm) => <OverviewBody farm={farm} />}</NeedFarm>
    </>
  );
}

function greeting(): "morning" | "afternoon" | "evening" {
  const h = new Date().getHours();
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

function OverviewBody({ farm }: { farm: FarmWithZones }) {
  const { farms } = useApp();
  const intel = useApi<Intel>(`/api/v1/farms/${farm.id}/intel`, { poll: 20000 });
  const recs = useApi<{ recommendations: (Recommendation & { zoneName?: string })[] }>(`/api/v1/recommendations?farmId=${farm.id}`, { poll: 30000 });
  const sat = useApi<{ zones: { id: string; name: string; crop: string; observations: { date: string; ndvi: number | null; cloud: number }[] }[]; simulated: boolean }>(`/api/v1/satellite/${farm.id}`);
  const [cropFilter, setCropFilter] = useState("all");
  const [range, setRange] = useState(60);
  const [selected, setSelected] = useState<string | null>(null);

  const zones = useMemo(() => (intel.data?.zones ?? []).filter((z) => cropFilter === "all" || z.crop === cropFilter), [intel.data, cropFilter]);
  const crops = [...new Set((intel.data?.zones ?? []).map((z) => z.crop))];

  const trend = useMemo(() => {
    if (!sat.data) return [];
    const since = new Date(Date.now() - range * 86400000).toISOString().slice(0, 10);
    const dates = [...new Set(sat.data.zones.flatMap((z) => z.observations.map((o) => o.date)))].filter((d) => d >= since).sort();
    return dates.map((d) => {
      const row: Record<string, number | string | null> = { date: d.slice(5) };
      for (const z of sat.data!.zones) {
        if (cropFilter !== "all" && z.crop !== cropFilter) continue;
        const o = z.observations.find((x) => x.date === d);
        row[z.name] = o?.ndvi ?? null;
      }
      return row;
    });
  }, [sat.data, range, cropFilter]);

  if (intel.error) return <ErrorState message={intel.error} retry={() => intel.reload()} />;
  const d = intel.data;
  const counts = { healthy: 0, watch: 0, high: 0, critical: 0, insufficient: 0 };
  zones.forEach((z) => counts[z.assessment.status]++);
  const withMoist = zones.filter((z) => z.reading?.soilMoisture != null);
  const avgMoist = withMoist.length ? withMoist.reduce((a, z) => a + z.reading!.soilMoisture, 0) / withMoist.length : null;
  const needIrr = zones.filter((z) => z.assessment.signals.water >= 0.3);
  const open = (recs.data?.recommendations ?? []).filter((r) => r.status === "open");
  const urgent = open.filter((r) => r.priority === "critical" || r.priority === "high");
  const totalArea = farms.reduce((a, f) => a + f.sizeAcres, 0);
  const colors = ["#22c55e", "#0ea5e9", "#a855f7", "#f59e0b", "#ef4444", "#14b8a6"];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Filters:</span>
        <Select value={cropFilter} onChange={(e) => setCropFilter(e.target.value)} className="h-9 w-auto rounded-full" aria-label="Crop filter">
          <option value="all">All crops</option>
          {crops.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select value={range} onChange={(e) => setRange(+e.target.value)} className="h-9 w-auto rounded-full" aria-label="Date range">
          <option value={30}>Last 30 days</option>
          <option value={60}>Last 60 days</option>
        </Select>
        {d && <span className="ml-auto text-xs text-muted">Updated {ago(new Date().toISOString())} · auto-refresh 20 s</span>}
      </div>

      {/* Bento row 1 */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="col-span-2 row-span-2 p-6 bg-forest text-cream border-forest relative overflow-hidden">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-lime/10 blur-2xl" />
          <div className="flex items-center justify-between">
            <span className="text-sm text-cream/70">Crop health score</span>
            <Badge tone="lime" className="bg-white/10 text-cream ring-white/25">Illustrative index</Badge>
          </div>
          {!d ? <Skeleton className="h-40 mt-6 opacity-30" /> : (
            <div className="mt-4 flex items-center gap-6">
              <div className="[&_circle:first-child]:stroke-white/10"><ScoreRing score={d.score} size={150} /></div>
              <div className="space-y-2.5 text-sm">
                <p className="font-display text-3xl leading-tight">{farm.name}</p>
                <p className="text-cream/70">{farm.sizeAcres} acres · {d.zones.length} zones · {farm.irrigation}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(Object.keys(counts) as (keyof typeof counts)[]).filter((k) => counts[k] > 0).map((k) => (
                    <span key={k} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs"><span className="size-2 rounded-full" style={{ background: STATUS[k].color }} />{counts[k]} {STATUS[k].label.toLowerCase()}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
          <p className="mt-5 text-xs text-cream/60">The average of zone scores from the explainable fusion engine. It is a decision aid, not a yield measurement.</p>
        </Card>
        <Stat label="Soil moisture" icon={<Droplets className="size-4" />} value={avgMoist != null ? avgMoist.toFixed(0) : "—"} unit="%" sub="Average across zone sensors" tag={withMoist[0] && <DataTag kind={originTag(withMoist[0].reading?.origin) as "simulated"} />} />
        <Stat label="Temperature" icon={<Thermometer className="size-4" />} value={d ? d.weather.current.temp.toFixed(0) : "—"} unit="°C" sub={d ? `${d.weather.current.humidity}% humidity` : ""} tag={d && <DataTag kind={d.weather.live ? "forecast" : "simulated"} />} />
        <Stat label="Active alerts" icon={<AlertTriangle className="size-4" />} value={urgent.length} tone={urgent.length ? "text-crit" : ""} sub={urgent.length ? "Inspection recommended" : "No urgent actions"} />
        <Stat label="Rain next 24 h" icon={<CloudRain className="size-4" />} value={d ? d.weather.daily[0].rain.toFixed(1) : "—"} unit="mm" sub={d ? `${d.weather.daily[0].rainProb}% probability` : ""} tag={d && <DataTag kind={d.weather.live ? "forecast" : "simulated"} />} />
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Stat label="Total farms" icon={<Tractor className="size-4" />} value={farms.length} sub={`${totalArea.toFixed(1)} acres cultivated`} />
        <Stat label="Healthy zones" value={counts.healthy} tone="text-leaf" sub={`${counts.watch} early warning`} />
        <Stat label="At-risk zones" value={counts.high} tone="text-orange" sub="High stress" />
        <Stat label="Critical zones" value={counts.critical} tone="text-crit" sub={`Irrigation needed: ${needIrr.map((z) => z.name).join(", ") || "none"}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3 overflow-hidden">
          <CardHeader title="Spatial farm health map" subtitle="Click a zone for details" icon={<Layers className="size-4" />} action={<Button size="sm" variant="ghost" href="/dashboard/satellite">Layers <ArrowRight className="size-3.5" /></Button>} />
          <div className="p-4">
            {d ? (
              <FarmMap center={[farm.location.lat, farm.location.lng]} boundary={farm.boundary} height={360} selectedId={selected} onZoneClick={setSelected}
                zones={zones.map((z) => ({ id: z.id, name: z.name, polygon: z.polygon, color: STATUS[z.assessment.status].color, label: `${z.crop} · ${z.assessment.score}/100 · ${STATUS[z.assessment.status].label}` }))} />
            ) : <Skeleton className="h-[360px]" />}
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
              {Object.entries(STATUS).map(([k, s]) => <span key={k} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color }} />{s.label}</span>)}
            </div>
            {selected && d && (() => {
              const z = d.zones.find((x) => x.id === selected)!;
              return (
                <div className="mt-3 rounded-2xl bg-soft p-4 text-sm flex flex-wrap items-center gap-3">
                  <b>{z.name} · {z.crop}</b><StatusBadge status={z.assessment.status} /><span className="text-muted">{z.assessment.label}</span>
                  <Link className="ml-auto text-leaf font-medium" href={`/dashboard/health?zone=${z.id}`}>Why? See explanation →</Link>
                </div>
              );
            })()}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Priority alerts" subtitle="Generated by the fusion engine" icon={<AlertTriangle className="size-4" />} action={<Button size="sm" variant="ghost" href="/dashboard/recommendations">All</Button>} />
          <div className="p-4 space-y-2">
            {!d ? [0, 1, 2].map((k) => <Skeleton key={k} className="h-16" />) : [...d.zones].sort((a, b) => a.assessment.score - b.assessment.score).filter((z) => z.assessment.status !== "healthy").slice(0, 4).map((z) => (
              <Link key={z.id} href={`/dashboard/health?zone=${z.id}`} className="block rounded-2xl border border-line p-3.5 hover:border-leaf/50 transition">
                <div className="flex items-center justify-between gap-2">
                  <b className="text-sm">{z.name}: {z.assessment.label}</b>
                  <StatusBadge status={z.assessment.status} />
                </div>
                <p className="text-xs text-muted mt-1">{z.assessment.interventions[0]?.title ?? z.assessment.verification[0] ?? "Monitor this zone."}</p>
              </Link>
            ))}
            {d && d.zones.every((z) => z.assessment.status === "healthy") && <Empty title="All zones look healthy" body="Keep monitoring; the engine re-evaluates every refresh." />}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Vegetation trend (NDVI)" subtitle="Per zone, cloud-free observations" action={sat.data?.simulated ? <DataTag kind="demo" /> : <DataTag kind="satellite" />} />
          <div className="h-64 p-4">
            {trend.length ? (
              <ResponsiveContainer>
                <AreaChart data={trend} margin={{ left: -20, right: 8, top: 8 }}>
                  <defs>{(sat.data?.zones ?? []).map((z, k) => <linearGradient key={z.id} id={`g${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={colors[k % 6]} stopOpacity={0.25} /><stop offset="100%" stopColor={colors[k % 6]} stopOpacity={0} /></linearGradient>)}</defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0.2, 0.9]} tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} />
                  {(sat.data?.zones ?? []).filter((z) => cropFilter === "all" || z.crop === cropFilter).map((z, k) => <Area key={z.id} type="monotone" dataKey={z.name} stroke={colors[k % 6]} fill={`url(#g${k})`} strokeWidth={2} connectNulls dot={false} />)}
                </AreaChart>
              </ResponsiveContainer>
            ) : <Skeleton className="h-full" />}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Recent AI scans" icon={<ScanLine className="size-4" />} action={<Button size="sm" variant="ghost" href="/dashboard/scanner">Scan</Button>} />
          <div className="p-4 space-y-2">
            {d?.recentScans.length ? d.recentScans.slice(0, 4).map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumbnail} alt="" className="size-12 rounded-xl object-cover bg-soft" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{s.result.category}</p>
                  <p className="text-xs text-muted">{s.crop} · {ago(s.createdAt)} · {Math.round(s.result.confidence * 100)}% conf.</p>
                </div>
                {s.review ? <DataTag kind="reviewed" /> : <DataTag kind="ai" />}
              </div>
            )) : d ? <Empty title="No scans yet" body="Photograph a leaf to add visual evidence." /> : <Skeleton className="h-40" />}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Upcoming farm activities" icon={<CalendarClock className="size-4" />} />
        <div className="p-4 grid gap-2 md:grid-cols-2">
          {open.slice(0, 6).map((r) => (
            <div key={r.id} className="flex items-start gap-3 rounded-2xl border border-line p-3">
              <PriorityBadge p={r.priority} />
              <div className="min-w-0">
                <p className="text-sm font-medium">{r.title}</p>
                <p className="text-xs text-muted">{r.zoneName} · {r.source === "expert" ? "Expert" : "Engine"} · {fmtDate(r.createdAt)}</p>
              </div>
            </div>
          ))}
          {farm.zones.filter((z) => z.harvestDate).map((z) => (
            <div key={z.id} className="flex items-start gap-3 rounded-2xl border border-line p-3">
              <Badge tone="lime">Harvest</Badge>
              <div><p className="text-sm font-medium">{z.name} · {z.crop}</p><p className="text-xs text-muted">Expected {fmtDate(z.harvestDate!)}</p></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
