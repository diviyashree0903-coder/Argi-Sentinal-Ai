"use client";
import { useT } from "@/components/i18n";
import { CloudRain, CloudSun, Droplets, Info, ShieldAlert, Thermometer, Wind } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NeedFarm } from "@/components/app-shell";
import { Badge, Card, CardHeader, cx, DataTag, ErrorState, PageHeader, Skeleton } from "@/components/ui";
import { ago, useApi } from "@/lib/client";
import type { WeatherT } from "@/lib/client-types";

type Resp = { weather: WeatherT & { currentLabel: string }; insights: { level: "info" | "warning" | "critical"; title: string; body: string }[] };

export default function WeatherPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="blue"><CloudSun className="size-3" />Weather intelligence</Badge>} title={t("page.weather.title")} subtitle={t("page.weather.subtitle")} />
      <NeedFarm>{(farm) => <Body farmId={farm.id} />}</NeedFarm>
    </>
  );
}

function Body({ farmId }: { farmId: string }) {
  const q = useApi<Resp>(`/api/v1/weather/${farmId}`, { poll: 10 * 60000 });
  if (q.error) return <ErrorState message={q.error} retry={() => q.reload()} />;
  if (!q.data) return <Skeleton className="h-96" />;
  const w = q.data.weather;
  const hourly = w.hourly.map((h) => ({ t: h.time.slice(11, 16), temp: h.temp, rainProb: h.rainProb, humidity: h.humidity }));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <DataTag kind={w.live ? "forecast" : "simulated"} /> Source: <b className="text-fg">{w.source}</b> · last updated {ago(w.fetchedAt)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6 bg-gradient-to-br from-sky-600 to-forest text-white border-0 relative overflow-hidden">
          <CloudSun className="absolute -right-6 -top-6 size-40 opacity-15" />
          <p className="text-sm opacity-80">Now</p>
          <p className="text-6xl font-semibold mt-2 tabular-nums">{w.current.temp.toFixed(0)}°</p>
          <p className="mt-1">{w.currentLabel}</p>
          <div className="mt-6 grid grid-cols-3 gap-2 text-sm">
            <span className="flex items-center gap-1.5"><Droplets className="size-4" />{w.current.humidity}%</span>
            <span className="flex items-center gap-1.5"><Wind className="size-4" />{w.current.wind.toFixed(0)} km/h</span>
            <span className="flex items-center gap-1.5"><CloudRain className="size-4" />{w.current.rain} mm</span>
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Next 24 hours" subtitle="Temperature and rain probability" />
          <div className="h-56 p-4">
            <ResponsiveContainer>
              <ComposedChart data={hourly} margin={{ left: -20, right: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="t" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} interval={2} />
                <YAxis yAxisId="t" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="p" orientation="right" domain={[0, 100]} hide />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} />
                <Bar yAxisId="p" dataKey="rainProb" name="Rain %" fill="#0ea5e9" fillOpacity={0.35} radius={[4, 4, 0, 0]} />
                <Line yAxisId="t" dataKey="temp" name="Temp °C" stroke="#f97316" strokeWidth={2.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="7-day forecast" />
        <div className="p-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {w.daily.map((d, k) => (
            <div key={d.date} className={cx("rounded-2xl p-3 text-center border", k === 0 ? "border-leaf bg-leaf/5" : "border-line")}>
              <p className="text-xs text-muted">{k === 0 ? "Today" : new Date(d.date).toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</p>
              <p className="text-xs mt-1 h-8">{d.label}</p>
              <p className="font-semibold tabular-nums">{d.tMax.toFixed(0)}° <span className="text-muted font-normal">{d.tMin.toFixed(0)}°</span></p>
              <p className="text-xs text-sky-600 dark:text-sky-300 mt-1">{d.rainProb}% · {d.rain.toFixed(1)} mm</p>
              <p className="text-[11px] text-muted">RH {Math.round(d.humidity)}% · {d.wind.toFixed(0)} km/h</p>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {q.data.insights.map((i) => {
          const Icon = i.title.includes("Heat") ? Thermometer : i.title.includes("Fungal") ? ShieldAlert : i.title.includes("Wind") ? Wind : Info;
          return (
            <Card key={i.title} className={cx("p-5 flex gap-4", i.level === "critical" ? "border-crit/40" : i.level === "warning" ? "border-warn/40" : "")}>
              <div className={cx("grid size-10 shrink-0 place-items-center rounded-xl", i.level === "critical" ? "bg-crit/10 text-crit" : i.level === "warning" ? "bg-warn/15 text-amber-600" : "bg-sky-500/10 text-sky-600")}><Icon className="size-5" /></div>
              <div><p className="font-semibold">{i.title}</p><p className="text-sm text-muted mt-1">{i.body}</p></div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
