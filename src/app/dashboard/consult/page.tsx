"use client";
import { useT } from "@/components/i18n";
import { Plus, Stethoscope } from "lucide-react";
import { useState } from "react";
import { NeedFarm, type FarmWithZones } from "@/components/app-shell";
import { ConsultThread, type ConsultRow } from "@/components/consult-thread";
import { Badge, Button, Card, cx, Empty, Field, Input, PageHeader, Select, Skeleton, Textarea } from "@/components/ui";
import { api, ago, useApi } from "@/lib/client";

export default function ConsultPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="green"><Stethoscope className="size-3" />Human in the loop</Badge>} title={t("page.consult.title")} subtitle={t("page.consult.subtitle")} />
      <NeedFarm>{(farm) => <Body farm={farm} />}</NeedFarm>
    </>
  );
}

function Body({ farm }: { farm: FarmWithZones }) {
  const q = useApi<{ consultations: ConsultRow[] }>("/api/v1/consultations", { poll: 20000 });
  const [sel, setSel] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState({ subject: "", message: "", zoneId: "" });
  const [busy, setBusy] = useState(false);
  const list = q.data?.consultations ?? [];
  const cur = list.find((c) => c.id === sel) ?? list[0];
  const create = async () => {
    setBusy(true);
    try {
      await api("/api/v1/consultations", { body: { farmId: farm.id, zoneId: f.zoneId || undefined, subject: f.subject, message: f.message } });
      setCreating(false); setF({ subject: "", message: "", zoneId: "" });
      q.reload(true);
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <div className="space-y-2">
        <Button className="w-full" onClick={() => setCreating(!creating)}><Plus className="size-4" />New consultation</Button>
        {creating && (
          <Card className="p-4 space-y-3">
            <Field label="Subject"><Input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder="Yellow patches in Zone C" /></Field>
            <Field label="Zone"><Select value={f.zoneId} onChange={(e) => setF({ ...f, zoneId: e.target.value })}><option value="">Whole farm</option>{farm.zones.map((z) => <option key={z.id} value={z.id}>{z.name} · {z.crop}</option>)}</Select></Field>
            <Field label="Describe the problem"><Textarea value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
            <Button onClick={create} loading={busy} disabled={f.subject.length < 3 || f.message.length < 3}>Send to experts</Button>
          </Card>
        )}
        {q.loading && !q.data ? <Skeleton className="h-40" /> : list.length === 0 ? <Card><Empty title="No consultations yet" /></Card> : list.map((c) => (
          <button key={c.id} onClick={() => setSel(c.id)} className={cx("w-full text-left rounded-2xl border p-3.5 transition", cur?.id === c.id ? "border-leaf bg-leaf/5" : "border-line bg-card")}>
            <p className="text-sm font-medium line-clamp-1">{c.subject}</p>
            <p className="text-xs text-muted mt-0.5">{c.zoneName ?? "Farm"} · {c.status.replace("_", " ")} · {ago(c.messages.at(-1)?.at ?? c.createdAt)}</p>
          </button>
        ))}
      </div>
      {cur ? <ConsultThread c={cur} onChange={() => q.reload(true)} /> : <Card><Empty title="Select a consultation" /></Card>}
    </div>
  );
}
