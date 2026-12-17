"use client";
import { useT } from "@/components/i18n";
import { CalendarDays, Droplets, Plus } from "lucide-react";
import { useState } from "react";
import { NeedFarm, type FarmWithZones } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, DataTag, ErrorState, Field, Input, PageHeader, Select, Skeleton, Stat } from "@/components/ui";
import { api, fmtDate, useApi } from "@/lib/client";
import type { Intel } from "@/lib/client-types";
import { CROPS } from "@/lib/knowledge";
import type { Intervention } from "@/lib/types";

export default function IrrigationPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="blue"><Droplets className="size-3" />Water management</Badge>} title={t("page.irrigation.title")} subtitle={t("page.irrigation.subtitle")} />
      <NeedFarm>{(farm) => <Body farm={farm} />}</NeedFarm>
    </>
  );
}

function Body({ farm }: { farm: FarmWithZones }) {
  const intel = useApi<Intel>(`/api/v1/farms/${farm.id}/intel`, { poll: 30000 });
  const logs = useApi<{ interventions: (Intervention & { zoneName?: string })[] }>(`/api/v1/interventions?farmId=${farm.id}`);
  const sus = useApi<{ recordedWaterLitres: number; estimatedWaterSavedLitres: number }>(`/api/v1/sustainability?farmId=${farm.id}`);
  const [form, setForm] = useState({ zoneId: farm.zones[0]?.id ?? "", litres: "", note: "" });
  const [busy, setBusy] = useState(false);
  if (intel.error) return <ErrorState message={intel.error} retry={() => intel.reload()} />;
  if (!intel.data) return <Skeleton className="h-96" />;
  const w = intel.data.weather;
  const rain3 = w.daily.slice(0, 3).reduce((a, d) => a + d.rain, 0);
  const irr = (logs.data?.interventions ?? []).filter((i) => i.type === "irrigation");

  const plan = intel.data.zones.map((z) => {
    const p = CROPS[z.crop] ?? CROPS.Tomato;
    const m = z.reading?.soilMoisture;
    let action = "No sensor: do a manual moisture check", when = "—", tone: "grey" | "green" | "amber" | "red" | "blue" = "grey";
    if (m != null) {
      if (m < p.moisture[0]) {
        if (rain3 >= 15) { action = `Below target, but ${rain3.toFixed(0)} mm of rain is expected: verify, then wait`; when = "Re-check in 24 h"; tone = "blue"; }
        else { action = `Irrigate to bring moisture from ${m.toFixed(0)}% to ~${Math.round((p.moisture[0] + p.moisture[1]) / 2)}%`; when = "Early morning tomorrow"; tone = m < p.moisture[0] * 0.75 ? "red" : "amber"; }
      } else if (m > p.moisture[1]) { action = "Above target: skip irrigation, check drainage"; when = "Skip"; tone = "blue"; }
      else { action = "Within target: no irrigation needed"; when = "Next check in 2 days"; tone = "green"; }
    }
    return { z, p, m, action, when, tone };
  });

  const log = async () => {
    setBusy(true);
    await api("/api/v1/interventions", { body: { farmId: farm.id, zoneId: form.zoneId, action: form.note || "Irrigation", type: "irrigation", waterLitres: form.litres ? +form.litres : undefined, areaShare: 1 / Math.max(1, farm.zones.length) } }).catch(() => {});
    setForm({ ...form, litres: "", note: "" });
    setBusy(false);
    logs.reload(true);
    sus.reload(true);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Stat label="Rain next 3 days" value={rain3.toFixed(0)} unit="mm" tag={<DataTag kind={w.live ? "forecast" : "simulated"} />} />
        <Stat label="Zones needing water" value={plan.filter((x) => x.tone === "red" || x.tone === "amber").length} sub={`of ${plan.length} zones`} />
        <Stat label="Water recorded" value={sus.data ? (sus.data.recordedWaterLitres / 1000).toFixed(1) : "—"} unit="m³" sub="From irrigation logs" />
        <Stat label="Estimated savings" value={sus.data ? (sus.data.estimatedWaterSavedLitres / 1000).toFixed(1) : "—"} unit="m³" tag={<DataTag kind="estimate" />} sub="vs irrigating the whole farm" />
      </div>
      <Card>
        <CardHeader title="Zone irrigation schedule" subtitle="Thresholds are crop-specific defaults; tune them per sensor in Soil & IoT" icon={<CalendarDays className="size-4" />} />
        <div className="p-4 overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="text-left text-muted text-xs"><tr><th className="py-2 font-normal">Zone</th><th className="font-normal">Crop / stage</th><th className="font-normal">Soil moisture</th><th className="font-normal">Target</th><th className="font-normal">Suggestion</th><th className="font-normal">When</th></tr></thead>
            <tbody>
              {plan.map(({ z, p, m, action, when, tone }) => (
                <tr key={z.id} className="border-t border-line">
                  <td className="py-3 font-medium">{z.name}</td>
                  <td>{z.crop}<br /><span className="text-xs text-muted">{z.stage}</span></td>
                  <td className="tabular-nums">{m != null ? `${m.toFixed(0)}%` : "—"} {z.reading && <DataTag kind={z.reading.origin === "measured" ? "measured" : "simulated"} />}</td>
                  <td className="tabular-nums">{p.moisture[0]}–{p.moisture[1]}%</td>
                  <td><Badge tone={tone}>{action}</Badge></td>
                  <td className="text-muted">{when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <p className="font-semibold">Log irrigation</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Zone"><Select value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>{farm.zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</Select></Field>
            <Field label="Water (litres)"><Input type="number" min={0} value={form.litres} onChange={(e) => setForm({ ...form, litres: e.target.value })} /></Field>
          </div>
          <Field label="Note"><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Drip, 40 minutes" /></Field>
          <Button onClick={log} loading={busy}><Plus className="size-4" />Add to log</Button>
        </Card>
        <Card>
          <CardHeader title="Water usage log" />
          <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
            {irr.length === 0 && <p className="text-sm text-muted">No irrigation logged yet.</p>}
            {irr.map((i) => <div key={i.id} className="flex justify-between text-sm border-b border-line pb-2"><span>{i.zoneName}: {i.action}</span><span className="text-muted tabular-nums">{i.waterLitres ? `${i.waterLitres.toLocaleString()} L` : "—"} · {fmtDate(i.at)}</span></div>)}
          </div>
        </Card>
      </div>
    </div>
  );
}
