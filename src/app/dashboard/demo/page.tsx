"use client";
import { useT } from "@/components/i18n";
import { CloudRain, Droplet, HeartPulse, RotateCcw, ShieldAlert, Thermometer, Unplug, Wand2 } from "lucide-react";
import { useState } from "react";
import { NeedFarm, useApp } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, cx, PageHeader, ScoreRing, StatusBadge } from "@/components/ui";
import { api, useApi } from "@/lib/client";
import type { Intel } from "@/lib/client-types";

const PRESETS = [
  { key: "dry", label: "Falling soil moisture", icon: Droplet, desc: "−12% moisture on every zone", tone: "text-sky-500" },
  { key: "heat", label: "Rising temperature", icon: Thermometer, desc: "+7°C air temperature", tone: "text-orange" },
  { key: "disease", label: "Increased disease risk", icon: ShieldAlert, desc: "Humid, high disease pressure", tone: "text-crit" },
  { key: "offline", label: "Sensor disconnection", icon: Unplug, desc: "All virtual nodes go offline", tone: "text-muted" },
  { key: "rain", label: "Rainfall", icon: CloudRain, desc: "35 mm forecast, wetter soils", tone: "text-sky-600" },
  { key: "recovery", label: "Crop recovery", icon: HeartPulse, desc: "Interventions take effect", tone: "text-leaf" },
] as const;

export default function DemoPage() {
  const { t } = useT();
  const { user } = useApp();
  if (user && !user.demo) return <p className="text-muted">The demo control panel is only available in demo accounts.</p>;
  return (
    <>
      <PageHeader eyebrow={<Badge tone="amber"><Wand2 className="size-3" />Hackathon demo mode</Badge>} title={t("page.demo.title")} subtitle={t("page.demo.subtitle")} />
      <NeedFarm>{(farm) => <Body farmId={farm.id} demo={farm.demo} />}</NeedFarm>
    </>
  );
}

function Body({ farmId, demo }: { farmId: string; demo: boolean }) {
  const intel = useApi<Intel>(`/api/v1/farms/${farmId}/intel`, { poll: 5000 });
  const [busy, setBusy] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const { reloadMe } = useApp();
  if (!demo) return <p className="text-muted">Select the demo farm in the top bar.</p>;
  const apply = async (preset: string, label: string) => {
    setBusy(preset);
    try {
      const r = await api<{ score: number }>("/api/v1/demo/scenario", { body: { farmId, preset } });
      setLog((l) => [`${new Date().toLocaleTimeString()}: ${label} → farm score ${r.score}`, ...l].slice(0, 8));
      intel.reload(true);
      reloadMe();
    } finally { setBusy(null); }
  };
  const reset = async () => {
    if (!confirm("Reset all demo data (scans, recommendations, readings) to the original seed?")) return;
    setBusy("reset-all");
    await api("/api/v1/demo/reset", { method: "POST" });
    setBusy(null);
    location.reload();
  };
  const sc = intel.data?.farm.scenario;
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRESETS.map((p) => (
            <button key={p.key} onClick={() => apply(p.key, p.label)} disabled={!!busy} className="group text-left rounded-3xl border border-line bg-card p-5 transition hover:border-leaf hover:-translate-y-0.5 disabled:opacity-60">
              <p.icon className={cx("size-7", p.tone)} />
              <p className="font-semibold mt-3">{p.label}</p>
              <p className="text-sm text-muted">{p.desc}</p>
              {busy === p.key && <p className="text-xs text-leaf mt-2">Applying…</p>}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => apply("reset", "Scenario reset")} disabled={!!busy}><RotateCcw className="size-4" />Clear scenario</Button>
          <Button variant="danger" onClick={reset} loading={busy === "reset-all"}>Reset entire demo dataset</Button>
        </div>
        <Card>
          <CardHeader title="Live zone response" subtitle="Polling every 5 s" />
          <div className="p-4 grid gap-3 sm:grid-cols-2">
            {intel.data?.zones.map((z) => (
              <div key={z.id} className="rounded-2xl border border-line p-4 flex items-center gap-4">
                <ScoreRing score={z.assessment.status === "insufficient" ? null : z.assessment.score} size={76} />
                <div className="text-sm min-w-0">
                  <b>{z.name} · {z.crop}</b>
                  <div className="my-1"><StatusBadge status={z.assessment.status} /></div>
                  <p className="text-xs text-muted truncate">{z.assessment.label} · moisture {z.reading ? `${z.reading.soilMoisture.toFixed(0)}%` : "offline"}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <Card className="p-5">
          <p className="font-semibold mb-3">Active scenario</p>
          {sc && <div className="grid grid-cols-2 gap-2 text-sm">{Object.entries(sc).map(([k, v]) => <div key={k} className="rounded-xl bg-soft px-3 py-2 flex justify-between"><span className="text-muted">{k}</span><b>{String(v)}</b></div>)}</div>}
          <div className="mt-4 text-center"><p className="text-xs text-muted">Farm score</p><p className="text-5xl font-semibold tabular-nums">{intel.data?.score ?? "—"}</p></div>
        </Card>
        <Card className="p-5">
          <p className="font-semibold mb-2">Event log</p>
          {log.length === 0 ? <p className="text-sm text-muted">Trigger a scenario to see it here. Alerts appear under Notifications and Recommendations.</p> : <ul className="text-xs font-mono space-y-1">{log.map((l, k) => <li key={k}>{l}</li>)}</ul>}
        </Card>
      </div>
    </div>
  );
}
