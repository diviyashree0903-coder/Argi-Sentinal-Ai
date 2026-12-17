"use client";
import { useT } from "@/components/i18n";
import { Battery, Cpu, Droplets, Gauge, Plus, Radio, Thermometer, Trash2, Wifi, WifiOff, Wind } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NeedFarm, type FarmWithZones } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, cx, DataTag, Empty, ErrorState, Field, Input, PageHeader, Select, Skeleton, Toggle } from "@/components/ui";
import { ago, api, useApi } from "@/lib/client";
import type { SensorDevice, SensorReading } from "@/lib/types";

type Dev = Omit<SensorDevice, "apiKeyHash"> & { zoneName?: string; online: boolean; lastReading?: SensorReading; ageMin: number | null };

export default function SensorsPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="lime"><Radio className="size-3" />IoT · live</Badge>} title={t("page.sensors.title")} subtitle={t("page.sensors.subtitle")} />
      <NeedFarm>{(farm) => <Body farm={farm} />}</NeedFarm>
    </>
  );
}

function Body({ farm }: { farm: FarmWithZones }) {
  const q = useApi<{ devices: Dev[] }>(`/api/v1/sensors?farmId=${farm.id}`, { poll: 10000 });
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  if (q.error) return <ErrorState message={q.error} retry={() => q.reload()} />;
  const devices = q.data?.devices ?? [];
  const dev = devices.find((d) => d.id === sel) ?? devices[0];
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted">{devices.filter((d) => d.online).length}/{devices.length} devices online · refreshes every 10 s</p>
        <Button onClick={() => setAdding(!adding)}><Plus className="size-4" />Register device</Button>
      </div>
      {adding && <Register farm={farm} onDone={() => { setAdding(false); q.reload(true); }} />}
      {q.loading && !q.data ? <Skeleton className="h-48" /> : devices.length === 0 ? (
        <Card><Empty icon={<Cpu className="size-5" />} title="No sensors registered" body="Register an ESP32 node, or add a virtual sensor to try live monitoring." action={<Button onClick={() => setAdding(true)}>Register device</Button>} /></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {devices.map((d) => {
            const r = d.lastReading;
            const low = r && r.soilMoisture < d.thresholds.moistureMin;
            return (
              <button key={d.id} onClick={() => setSel(d.id)} className={cx("text-left rounded-3xl border bg-card p-4 transition", dev?.id === d.id ? "border-leaf ring-4 ring-leaf/10" : "border-line hover:border-leaf/40")}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold truncate">{d.name}</span>
                  {d.online ? <span className="relative flex size-2.5"><span className="absolute inline-flex size-full rounded-full bg-leaf animate-pulse-ring" /><span className="relative size-2.5 rounded-full bg-leaf" /></span> : <WifiOff className="size-4 text-crit" />}
                </div>
                <p className="text-xs text-muted">{d.zoneName} · {d.virtual ? "virtual" : "hardware"}</p>
                <div className="mt-3 flex items-end gap-1"><span className={cx("text-3xl font-semibold tabular-nums", low && "text-crit")}>{r ? r.soilMoisture.toFixed(0) : "—"}</span><span className="text-sm text-muted mb-1">% moisture</span></div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] text-muted">
                  <span className="flex items-center gap-1"><Thermometer className="size-3" />{r?.airTemp?.toFixed?.(1) ?? "—"}°</span>
                  <span className="flex items-center gap-1"><Wind className="size-3" />{r?.humidity ?? "—"}%</span>
                  <span className="flex items-center gap-1"><Battery className="size-3" />{r?.battery ?? d.battery}%</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {r && <DataTag kind={r.origin === "measured" ? "measured" : "simulated"} />}
                  {!d.online && <Badge tone="red">Offline {d.ageMin != null ? `· ${d.ageMin} min` : ""}</Badge>}
                  {low && <Badge tone="red">Below {d.thresholds.moistureMin}%</Badge>}
                </div>
              </button>
            );
          })}
        </div>
      )}
      {dev && <DeviceDetail dev={dev} onDeleted={() => q.reload(true)} />}
    </div>
  );
}

function DeviceDetail({ dev, onDeleted }: { dev: Dev; onDeleted: () => void }) {
  const [hours, setHours] = useState(24);
  const q = useApi<{ readings: SensorReading[] }>(`/api/v1/sensors/${dev.id}/readings?hours=${hours}`, { poll: 15000 });
  const data = (q.data?.readings ?? []).map((r) => ({ t: new Date(r.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), moisture: r.soilMoisture, air: r.airTemp, soil: r.soilTemp, humidity: r.humidity, ph: r.ph, ec: r.ec }));
  const step = Math.max(1, Math.floor(data.length / 120));
  const thin = data.filter((_, k) => k % step === 0 || k === data.length - 1);
  const last = q.data?.readings.at(-1);
  const del = async () => {
    if (!confirm(`Remove ${dev.name}? Its readings stay in history.`)) return;
    await api(`/api/v1/sensors?id=${dev.id}`, { method: "DELETE" });
    onDeleted();
  };
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <Card>
        <CardHeader title={`${dev.name}: history`} subtitle={dev.zoneName} icon={<Gauge className="size-4" />} action={<Select value={hours} onChange={(e) => setHours(+e.target.value)} className="h-8 w-auto rounded-full text-xs"><option value={6}>6 h</option><option value={24}>24 h</option><option value={48}>48 h</option><option value={168}>7 days</option></Select>} />
        <div className="p-4 h-72">
          {q.loading && !q.data ? <Skeleton className="h-full" /> : (
            <ResponsiveContainer>
              <LineChart data={thin} margin={{ left: -18, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="t" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} minTickGap={30} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceArea y1={dev.thresholds.moistureMin} y2={dev.thresholds.moistureMax} fill="#22c55e" fillOpacity={0.06} />
                <Line dataKey="moisture" name="Soil moisture %" stroke="#0ea5e9" strokeWidth={2} dot={false} />
                <Line dataKey="air" name="Air temp °C" stroke="#f97316" strokeWidth={1.5} dot={false} />
                <Line dataKey="soil" name="Soil temp °C" stroke="#a855f7" strokeWidth={1.5} dot={false} />
                <Line dataKey="humidity" name="Humidity %" stroke="#22c55e" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
      <Card className="p-5 space-y-3 text-sm">
        <div className="flex items-center justify-between"><b>Device</b>{dev.online ? <Badge tone="green"><Wifi className="size-3" />Online</Badge> : <Badge tone="red">Offline</Badge>}</div>
        <Row k="Hardware" v={dev.hardware} />
        <Row k="Soil pH" v={last && !Number.isNaN(last.ph) ? last.ph.toFixed(2) : "—"} />
        <Row k="EC" v={last && !Number.isNaN(last.ec) ? `${last.ec.toFixed(2)} dS/m` : "—"} />
        <Row k="Rainfall (last)" v={last ? `${last.rainfall} mm` : "—"} />
        <Row k="Last reading" v={last ? ago(last.ts) : "never"} />
        <Row k="Moisture thresholds" v={`${dev.thresholds.moistureMin}–${dev.thresholds.moistureMax}%`} />
        <Row k="Max temperature" v={`${dev.thresholds.tempMax}°C`} />
        <Row k="Calibrated" v={dev.calibration.calibratedAt} />
        <p className="text-xs text-muted">{dev.calibration.method}</p>
        <Button variant="secondary" size="sm" onClick={del}><Trash2 className="size-3.5" />Remove device</Button>
      </Card>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-4 border-b border-line pb-2"><span className="text-muted">{k}</span><span className="text-right">{v}</span></div>;

function Register({ farm, onDone }: { farm: FarmWithZones; onDone: () => void }) {
  const [f, setF] = useState({ name: "", zoneId: farm.zones[0]?.id ?? "", hardware: "ESP32 + capacitive soil moisture v2 + DHT22", virtual: true });
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState<{ id: string; key: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ device: { id: string }; apiKey?: string }>("/api/v1/sensors", { body: { farmId: farm.id, ...f } });
      if (r.apiKey) setKey({ id: r.device.id, key: r.apiKey });
      else onDone();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  if (key) {
    const origin = typeof window !== "undefined" ? location.origin : "";
    return (
      <Card className="p-5 space-y-3">
        <p className="font-semibold">Device registered. Copy this key now; it will not be shown again.</p>
        <pre className="rounded-xl bg-night text-lime p-4 text-xs overflow-x-auto">{`curl -X POST ${origin}/api/v1/sensors/readings \\
  -H "content-type: application/json" \\
  -H "x-device-id: ${key.id}" \\
  -H "x-device-key: ${key.key}" \\
  -d '{"soilMoisture":31.5,"soilTemp":26.1,"airTemp":29.4,"humidity":71,"battery":96}'`}</pre>
        <p className="text-xs text-muted">From an ESP32, send the same JSON with HTTPClient every 5–15 minutes. For MQTT, run a bridge that subscribes to <code>farms/+/sensors/+</code> and forwards to this endpoint (see docs/IOT.md).</p>
        <Button onClick={onDone}>Done</Button>
      </Card>
    );
  }
  return (
    <Card className="p-5 grid gap-4 md:grid-cols-4 items-end">
      <Field label="Device name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="ESP32 node North" /></Field>
      <Field label="Zone"><Select value={f.zoneId} onChange={(e) => setF({ ...f, zoneId: e.target.value })}>{farm.zones.map((z) => <option key={z.id} value={z.id}>{z.name} · {z.crop}</option>)}</Select></Field>
      <Field label="Hardware"><Input value={f.hardware} onChange={(e) => setF({ ...f, hardware: e.target.value })} /></Field>
      <div><Toggle checked={f.virtual} onChange={(v) => setF({ ...f, virtual: v })} label="Virtual simulator" desc="No hardware needed" /></div>
      {err && <p className="md:col-span-4 text-sm text-crit">{err}</p>}
      <div className="md:col-span-4 flex gap-2"><Button onClick={submit} loading={busy} disabled={f.name.length < 2}><Droplets className="size-4" />Register</Button></div>
    </Card>
  );
}
