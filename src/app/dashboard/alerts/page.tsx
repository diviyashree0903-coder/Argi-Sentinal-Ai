"use client";
import { useT } from "@/components/i18n";
import { Bug, ShieldAlert, ShieldCheck, Wind } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NeedFarm } from "@/components/app-shell";
import { Badge, Card, CardHeader, cx, DataTag, ErrorState, PageHeader, Skeleton, type Tone } from "@/components/ui";
import { useApi } from "@/lib/client";

const FarmMap = dynamic(() => import("@/components/farm-map"), { ssr: false, loading: () => <Skeleton className="h-[400px]" /> });

type Risk = { zoneId: string; zoneName: string; crop: string; polygon: [number, number][]; days: { risk: number; why: string[] }[]; peak: number; level: "low" | "moderate" | "high"; drivers: string[]; likelyDiseases: string[] };
const LV: Record<string, { tone: Tone; color: string }> = { low: { tone: "green", color: "#22c55e" }, moderate: { tone: "amber", color: "#f59e0b" }, high: { tone: "red", color: "#ef4444" } };
const riskColor = (r: number) => (r >= 0.7 ? "#ef4444" : r >= 0.45 ? "#f97316" : r >= 0.25 ? "#eab308" : "#22c55e");

export default function AlertsPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="red"><Bug className="size-3" />Outbreak early warning</Badge>} title={t("page.alerts.title")} subtitle={t("page.alerts.subtitle")} />
      <NeedFarm>{(farm) => <Body farmId={farm.id} center={[farm.location.lat, farm.location.lng]} boundary={farm.boundary} />}</NeedFarm>
    </>
  );
}

function Body({ farmId, center, boundary }: { farmId: string; center: [number, number]; boundary: [number, number][] }) {
  const q = useApi<{ dates: string[]; zones: Risk[]; weatherSource: string; disclaimer: string }>(`/api/v1/ai/risk-prediction?farmId=${farmId}`, { poll: 60000 });
  const [day, setDay] = useState(0);
  if (q.error) return <ErrorState message={q.error} retry={() => q.reload()} />;
  if (!q.data) return <Skeleton className="h-96" />;
  const { zones, dates } = q.data;
  const chart = dates.map((d, k) => Object.fromEntries([["date", d.slice(5)], ...zones.map((z) => [z.zoneName, Math.round(z.days[k].risk * 100)])]));
  const colors = ["#22c55e", "#0ea5e9", "#a855f7", "#f59e0b", "#ef4444"];
  const hot = zones.filter((z) => z.days[day].risk >= 0.45);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted"><DataTag kind="estimate" />Weather: {q.data.weatherSource}</div>
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <Card className="p-4">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {dates.map((d, k) => <button key={d} onClick={() => setDay(k)} className={cx("rounded-full px-3 h-8 text-xs font-medium border transition", day === k ? "bg-forest text-cream border-forest dark:bg-lime dark:text-forest" : "border-line hover:border-leaf/50")}>{k === 0 ? "Today" : new Date(d).toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</button>)}
          </div>
          <FarmMap center={center} boundary={boundary} height={400} zones={zones.map((z) => ({ id: z.zoneId, name: z.zoneName, polygon: z.polygon, color: riskColor(z.days[day].risk), label: `${z.crop} · risk ${Math.round(z.days[day].risk * 100)}%` }))} />
          {hot.length > 1 && <p className="mt-3 text-sm flex items-center gap-2"><Wind className="size-4 text-orange" />Potential spread: {hot.map((h) => h.zoneName).join(" ↔ ")} are adjacent elevated-risk zones. Inspect boundaries between them.</p>}
        </Card>
        <div className="space-y-3">
          {zones.sort((a, b) => b.peak - a.peak).map((z) => (
            <Card key={z.zoneId} className="p-4">
              <div className="flex items-center justify-between"><b>{z.zoneName} · {z.crop}</b><Badge tone={LV[z.level].tone}>{z.level} risk · peak {Math.round(z.peak * 100)}%</Badge></div>
              {z.drivers.length > 0 && <p className="text-xs text-muted mt-1.5">Drivers: {z.drivers.join(", ")}</p>}
              {z.level !== "low" && <p className="text-xs mt-1">Watch for: {z.likelyDiseases.join(", ")}</p>}
              <p className="text-xs mt-2 flex gap-1.5">{z.level === "low" ? <ShieldCheck className="size-3.5 text-leaf" /> : <ShieldAlert className="size-3.5 text-orange" />}
                {z.level === "high" ? "Scout this zone every 2 days, improve airflow, avoid evening irrigation, and keep a leaf scan record." : z.level === "moderate" ? "Scout weekly and after rain. Remove infected debris." : "Routine monitoring."}
              </p>
            </Card>
          ))}
        </div>
      </div>
      <Card>
        <CardHeader title="Risk trend" subtitle="Estimated risk index (0–100) per zone" />
        <div className="h-64 p-4">
          <ResponsiveContainer>
            <LineChart data={chart} margin={{ left: -20, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {zones.map((z, k) => <Line key={z.zoneId} dataKey={z.zoneName} stroke={colors[k % 5]} strokeWidth={2} dot={{ r: 2 }} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <p className="text-xs text-muted">{q.data.disclaimer} Community risk alerts (anonymised regional signals) are planned once enough farms opt in.</p>
    </div>
  );
}
