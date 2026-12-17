"use client";
import { useT } from "@/components/i18n";
import { Download, MapPin, Plus, Trash2, Undo2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useApp, type FarmWithZones } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, Empty, Field, Input, PageHeader, Select, Skeleton } from "@/components/ui";
import { api, fmtDate } from "@/lib/client";
import { CROP_NAMES, crop } from "@/lib/knowledge";

const FarmMap = dynamic(() => import("@/components/farm-map"), { ssr: false, loading: () => <Skeleton className="h-[360px]" /> });
const ZONE_COLORS = ["#22c55e", "#0ea5e9", "#a855f7", "#f59e0b", "#ef4444", "#14b8a6"];

export default function FarmsPage() {
  const { t } = useT();
  const { farms, user } = useApp();
  return (
    <>
      <PageHeader title={t("page.farms.title")} subtitle={t("page.farms.subtitle")} actions={user?.role !== "expert" && <Button href="/onboarding"><Plus className="size-4" />Add farm</Button>} />
      {farms.length === 0 ? <Card><Empty title="No farms yet" action={<Button href="/onboarding">Set up a farm</Button>} /></Card> : <div className="space-y-6">{farms.map((f) => <FarmCard key={f.id} farm={f} />)}</div>}
    </>
  );
}

function FarmCard({ farm }: { farm: FarmWithZones }) {
  const { reloadFarms, user } = useApp();
  const [drawing, setDrawing] = useState(false);
  const [pts, setPts] = useState<[number, number][]>([]);
  const [z, setZ] = useState({ name: `Zone ${String.fromCharCode(65 + farm.zones.length)}`, crop: "Tomato", stage: "Vegetative" });
  const [busy, setBusy] = useState(false);
  const canEdit = user?.role !== "expert" && (farm.ownerId === user?.id || user?.role === "admin" || user?.role === "manager");
  const saveZone = async () => {
    setBusy(true);
    try {
      await api(`/api/v1/farms/${farm.id}/zones`, { body: { ...z, polygon: pts } });
      setDrawing(false); setPts([]);
      reloadFarms();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!confirm(`Delete ${farm.name} and all of its zones, sensors and records? This cannot be undone.`)) return;
    try { await api(`/api/v1/farms/${farm.id}`, { method: "DELETE" }); reloadFarms(); } catch (e) { alert((e as Error).message); }
  };
  return (
    <Card className="overflow-hidden">
      <CardHeader title={<span className="flex items-center gap-2">{farm.name}{farm.demo && <Badge tone="amber">Demo</Badge>}</span>} subtitle={<span className="flex items-center gap-1"><MapPin className="size-3.5" />{farm.place || `${farm.location.lat.toFixed(4)}, ${farm.location.lng.toFixed(4)}`} · {farm.sizeAcres} acres · {farm.irrigation} · {farm.soilType}</span>}
        action={<div className="flex gap-1"><Button size="sm" variant="ghost" href={`/api/v1/farms/${farm.id}/geojson`}><Download className="size-3.5" />GeoJSON</Button>{canEdit && !farm.demo && <Button size="sm" variant="ghost" onClick={del}><Trash2 className="size-3.5" /></Button>}</div>} />
      <div className="grid gap-4 p-5 lg:grid-cols-2">
        <div>
          <FarmMap center={[farm.location.lat, farm.location.lng]} boundary={farm.boundary} height={360} draft={drawing ? pts : undefined} onMapClick={drawing ? (p) => setPts([...pts, p]) : undefined}
            zones={farm.zones.map((zn, k) => ({ id: zn.id, name: zn.name, polygon: zn.polygon, color: ZONE_COLORS[k % 6], label: `${zn.crop} · ${zn.stage}` }))} />
          {canEdit && (drawing ? (
            <div className="mt-3 rounded-2xl bg-soft p-3 space-y-3">
              <p className="text-sm">Click the map to place zone corners ({pts.length} placed, at least 3 needed).</p>
              <div className="grid grid-cols-3 gap-2">
                <Field label="Name"><Input value={z.name} onChange={(e) => setZ({ ...z, name: e.target.value })} /></Field>
                <Field label="Crop"><Select value={z.crop} onChange={(e) => setZ({ ...z, crop: e.target.value })}>{CROP_NAMES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="Stage"><Select value={z.stage} onChange={(e) => setZ({ ...z, stage: e.target.value })}>{crop(z.crop).stages.map((s) => <option key={s}>{s}</option>)}</Select></Field>
              </div>
              <div className="flex gap-2"><Button size="sm" onClick={saveZone} loading={busy} disabled={pts.length < 3}>Save zone</Button><Button size="sm" variant="ghost" onClick={() => setPts(pts.slice(0, -1))}><Undo2 className="size-3.5" />Undo</Button><Button size="sm" variant="ghost" onClick={() => { setDrawing(false); setPts([]); }}>Cancel</Button></div>
            </div>
          ) : <Button size="sm" variant="secondary" className="mt-3" onClick={() => setDrawing(true)}><Plus className="size-3.5" />Draw a new zone</Button>)}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted text-left"><tr><th className="py-2 font-normal">Zone</th><th className="font-normal">Crop</th><th className="font-normal">Stage</th><th className="font-normal">Sown</th><th className="font-normal">Harvest</th></tr></thead>
            <tbody>{farm.zones.map((zn, k) => <tr key={zn.id} className="border-t border-line"><td className="py-2.5"><span className="inline-block size-2.5 rounded-sm mr-2" style={{ background: ZONE_COLORS[k % 6] }} />{zn.name}</td><td>{zn.crop}{zn.variety ? <span className="text-muted"> · {zn.variety}</span> : ""}</td><td>{zn.stage}</td><td className="text-muted">{zn.sowingDate ? fmtDate(zn.sowingDate) : "—"}</td><td className="text-muted">{zn.harvestDate ? fmtDate(zn.harvestDate) : "—"}</td></tr>)}</tbody>
          </table>
          {farm.zones.length === 0 && <p className="text-sm text-muted py-4">No zones yet. Draw one on the map.</p>}
        </div>
      </div>
    </Card>
  );
}
