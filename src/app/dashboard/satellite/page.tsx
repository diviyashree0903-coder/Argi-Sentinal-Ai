"use client";
import { useT } from "@/components/i18n";
import { Cloud, Download, GitCompare, Satellite, TriangleAlert, Upload } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NeedFarm, useApp, type FarmWithZones } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, cx, DataTag, ErrorState, PageHeader, Select, Skeleton } from "@/components/ui";
import { api, useApi } from "@/lib/client";
import type { SatelliteObservation } from "@/lib/types";

const FarmMap = dynamic(() => import("@/components/farm-map"), { ssr: false, loading: () => <Skeleton className="h-[480px]" /> });

type Idx = "ndvi" | "ndre" | "ndmi";
const IDX: Record<Idx, { label: string; desc: string; t: [number, number, number] }> = {
  ndvi: { label: "NDVI", desc: "Vegetation vigour / canopy greenness", t: [0.6, 0.45, 0.3] },
  ndre: { label: "NDRE", desc: "Red-edge, chlorophyll-related", t: [0.32, 0.26, 0.2] },
  ndmi: { label: "NDMI", desc: "Canopy moisture-related", t: [0.2, 0.1, 0.0] },
};
const colorFor = (idx: Idx, v: number | null | undefined) => {
  if (v == null) return "#9ca3af";
  const [g, y, o] = IDX[idx].t;
  return v >= g ? "#22c55e" : v >= y ? "#eab308" : v >= o ? "#f97316" : "#ef4444";
};

interface SatResp { farm: { boundary: [number, number][]; location: { lat: number; lng: number } }; zones: { id: string; name: string; crop: string; polygon: [number, number][]; observations: SatelliteObservation[] }[]; simulated: boolean; note: string }

export default function SatellitePage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="lime"><Satellite className="size-3" />Sentinel-2 · 10 m</Badge>} title={t("page.satellite.title")} subtitle={t("page.satellite.subtitle")} />
      <NeedFarm>{(farm) => <Body farm={farm} />}</NeedFarm>
    </>
  );
}

function Body({ farm }: { farm: FarmWithZones }) {
  const { reloadFarms } = useApp();
  const q = useApi<SatResp>(`/api/v1/satellite/${farm.id}`);
  const [idx, setIdx] = useState<Idx>("ndvi");
  const [date, setDate] = useState<string>("");
  const [before, setBefore] = useState<string>("");
  const [compare, setCompare] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const dates = useMemo(() => [...new Set((q.data?.zones ?? []).flatMap((z) => z.observations.map((o) => o.date)))].sort(), [q.data]);
  const cur = date || dates[dates.length - 1];
  const prev = before || dates[Math.max(0, dates.length - 6)];

  if (q.error) return <ErrorState message={q.error} retry={() => q.reload()} />;
  if (!q.data) return <Skeleton className="h-[560px]" />;
  const d = q.data;
  const obsAt = (zid: string, dt: string) => d.zones.find((z) => z.id === zid)?.observations.find((o) => o.date === dt);
  const mapZones = (dt: string) => d.zones.map((z) => {
    const o = obsAt(z.id, dt);
    const v = o?.[idx];
    return { id: z.id, name: z.name, polygon: z.polygon, color: colorFor(idx, v), dashed: v == null, label: `${z.crop} · ${IDX[idx].label} ${v != null ? v.toFixed(2) : "no data"}${o ? ` · cloud ${o.cloud}%` : ""}` };
  });
  const curObs = d.zones.map((z) => obsAt(z.id, cur)).filter(Boolean) as SatelliteObservation[];
  const cloud = curObs.length ? Math.round(curObs.reduce((a, o) => a + o.cloud, 0) / curObs.length) : null;

  const anomalies = d.zones.map((z) => {
    const vals = z.observations.map((o) => o[idx]).filter((v): v is number => v != null);
    if (vals.length < 3) return null;
    const latest = vals[vals.length - 1];
    const sorted = [...vals.slice(0, -1)].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const peak = Math.max(...vals.slice(0, -1));
    const drop = latest - Math.max(median, peak - 0.05);
    return drop < -0.06 ? { z, latest, median, drop } : null;
  }).filter(Boolean) as { z: SatResp["zones"][0]; latest: number; median: number; drop: number }[];

  const selZone = d.zones.find((z) => z.id === sel) ?? d.zones[0];
  const series = selZone.observations.map((o) => ({ date: o.date.slice(5), ndvi: o.ndvi, ndre: o.ndre, ndmi: o.ndmi, cloud: o.cloud }));

  const importGeo = async (file: File) => {
    try {
      const gj = JSON.parse(await file.text());
      const feats = (gj.features ?? [gj]).filter((f: { geometry?: { type: string } }) => f.geometry?.type === "Polygon" && (f as { properties?: { kind?: string } }).properties?.kind !== "farm");
      let n = 0;
      for (const f of feats.slice(0, 20)) {
        const ring = (f.geometry.coordinates[0] as [number, number][]).map(([lng, lat]) => [lat, lng] as [number, number]);
        await api(`/api/v1/farms/${farm.id}/zones`, { body: { name: f.properties?.name ?? `Imported ${++n}`, crop: f.properties?.crop ?? "Tomato", stage: f.properties?.stage ?? "Vegetative", polygon: ring.slice(0, -1) } });
      }
      setMsg(`Imported ${feats.length} zone(s).`);
      q.reload();
      reloadFarms();
    } catch (e) {
      setMsg("Import failed: " + (e as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      {d.simulated && <div className="rounded-2xl border border-warn/30 bg-warn/10 p-3 text-sm flex gap-2"><DataTag kind="demo" /><span>{d.note}</span></div>}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border border-line bg-card p-1">
          {(Object.keys(IDX) as Idx[]).map((k) => (
            <button key={k} onClick={() => setIdx(k)} className={cx("rounded-full px-4 h-8 text-sm font-medium transition", idx === k ? "bg-forest text-cream dark:bg-lime dark:text-forest" : "text-muted hover:text-fg")}>{IDX[k].label}</button>
          ))}
        </div>
        <Select value={cur} onChange={(e) => setDate(e.target.value)} className="h-10 w-auto rounded-full" aria-label="Observation date">
          {dates.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
        </Select>
        <Button variant={compare ? "primary" : "secondary"} onClick={() => setCompare(!compare)}><GitCompare className="size-4" />Before / after</Button>
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload className="size-4" />Import GeoJSON</Button>
          <Button variant="secondary" href={`/api/v1/farms/${farm.id}/geojson`}><Download className="size-4" />Export</Button>
          <input ref={fileRef} type="file" accept=".geojson,application/geo+json,application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importGeo(e.target.files[0])} />
        </div>
      </div>
      {msg && <p className="text-sm text-muted">{msg}</p>}

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card className="p-4">
          <div className={cx("grid gap-3", compare && "md:grid-cols-2")}>
            {compare && (
              <div>
                <div className="mb-2 flex items-center gap-2 text-sm"><b>Before</b>
                  <Select value={prev} onChange={(e) => setBefore(e.target.value)} className="h-8 w-auto rounded-full text-xs">{dates.map((dt) => <option key={dt}>{dt}</option>)}</Select>
                </div>
                <FarmMap center={[d.farm.location.lat, d.farm.location.lng]} boundary={d.farm.boundary} zones={mapZones(prev)} height={440} onZoneClick={setSel} selectedId={sel} fitKey={"b" + farm.id} />
              </div>
            )}
            <div>
              {compare && <div className="mb-2 text-sm"><b>After</b> · {cur}</div>}
              <FarmMap center={[d.farm.location.lat, d.farm.location.lng]} boundary={d.farm.boundary} zones={mapZones(cur)} height={compare ? 440 : 520} onZoneClick={setSel} selectedId={sel} fitKey={"a" + farm.id} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            {[["#22c55e", "Healthy"], ["#eab308", "Early warning"], ["#f97316", "High stress"], ["#ef4444", "Critical stress"], ["#9ca3af", "Insufficient data (cloud)"]].map(([c, l]) => <span key={l} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: c }} />{l}</span>)}
            <span className="ml-auto inline-flex items-center gap-1"><Cloud className="size-3.5" />Cloud cover {cloud ?? "—"}% · observed {cur}</span>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title={`${selZone.name} · ${selZone.crop}`} subtitle={IDX[idx].desc} />
            <div className="p-4 h-56">
              <ResponsiveContainer>
                <LineChart data={series} margin={{ left: -24, right: 6, top: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[-0.1, 0.9]} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} />
                  <ReferenceLine y={IDX[idx].t[1]} stroke="#eab308" strokeDasharray="4 4" />
                  <Line dataKey={idx} stroke="#22c55e" strokeWidth={2.5} connectNulls dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="px-4 pb-4">
              <table className="w-full text-xs">
                <thead className="text-muted"><tr><th className="text-left font-normal py-1">Date</th><th className="font-normal">NDVI</th><th className="font-normal">NDRE</th><th className="font-normal">NDMI</th><th className="font-normal">Cloud</th></tr></thead>
                <tbody>{selZone.observations.slice(-5).reverse().map((o) => <tr key={o.date} className="border-t border-line text-center tabular-nums"><td className="text-left py-1">{o.date}</td><td>{o.ndvi?.toFixed(2) ?? "—"}</td><td>{o.ndre?.toFixed(2) ?? "—"}</td><td>{o.ndmi?.toFixed(2) ?? "—"}</td><td>{o.cloud}%</td></tr>)}</tbody>
              </table>
            </div>
          </Card>
          <Card>
            <CardHeader title="Vegetation anomalies" subtitle={`${IDX[idx].label} drop vs recent history`} icon={<TriangleAlert className="size-4" />} />
            <div className="p-4 space-y-2">
              {anomalies.length === 0 ? <p className="text-sm text-muted">No significant drops detected.</p> : anomalies.map((a) => (
                <button key={a.z.id} onClick={() => setSel(a.z.id)} className="w-full text-left rounded-xl border border-orange/30 bg-orange/5 p-3 text-sm">
                  <b>{a.z.name}</b>: {IDX[idx].label} {a.latest.toFixed(2)} ({a.drop.toFixed(2)} vs baseline). Inspect the zone; the cause is unknown until verified.
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
