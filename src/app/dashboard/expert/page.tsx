"use client";
import { useT } from "@/components/i18n";
import { CheckCircle2, ClipboardCheck, PencilLine, UserCheck } from "lucide-react";
import { useState } from "react";
import { ConsultThread, type ConsultRow } from "@/components/consult-thread";
import { Badge, Button, Card, CardHeader, cx, DataTag, Empty, Field, Input, PageHeader, Skeleton, Stat, Textarea } from "@/components/ui";
import { api, ago, useApi } from "@/lib/client";
import type { Scan } from "@/lib/types";

type ScanRow = Scan & { zoneName?: string };

export default function ExpertDesk() {
  const { t } = useT();
  const pending = useApi<{ scans: ScanRow[] }>("/api/v1/ai/scans?pending=1", { poll: 30000 });
  const all = useApi<{ scans: ScanRow[] }>("/api/v1/ai/scans");
  const cons = useApi<{ consultations: ConsultRow[] }>("/api/v1/consultations", { poll: 20000 });
  const [sel, setSel] = useState<string | null>(null);
  const [selC, setSelC] = useState<string | null>(null);
  const scans = pending.data?.scans ?? [];
  const cur = scans.find((s) => s.id === sel) ?? scans[0];
  const clist = cons.data?.consultations ?? [];
  const curC = clist.find((c) => c.id === selC) ?? clist.find((c) => c.status !== "resolved") ?? clist[0];
  const reviewed = (all.data?.scans ?? []).filter((s) => s.review);
  return (
    <>
      <PageHeader eyebrow={<Badge tone="green"><UserCheck className="size-3" />Expert desk</Badge>} title={t("page.expert.title")} subtitle={t("page.expert.subtitle")} />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <Stat label="Scans awaiting review" value={scans.length} />
        <Stat label="Reviewed scans" value={reviewed.length} />
        <Stat label="Open consultations" value={clist.filter((c) => c.status !== "resolved").length} />
        <Stat label="Resolved" value={clist.filter((c) => c.status === "resolved").length} />
      </div>
      <h2 className="font-display text-3xl mb-3">AI findings to verify</h2>
      {pending.loading && !pending.data ? <Skeleton className="h-64" /> : scans.length === 0 ? <Card><Empty icon={<ClipboardCheck className="size-5" />} title="All scans reviewed" /></Card> : (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="space-y-2 max-h-[560px] overflow-y-auto">
            {scans.map((s) => (
              <button key={s.id} onClick={() => setSel(s.id)} className={cx("flex w-full gap-3 rounded-2xl border p-2.5 text-left", cur?.id === s.id ? "border-leaf bg-leaf/5" : "border-line bg-card")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumbnail} alt="" className="size-14 rounded-xl object-cover" />
                <div className="min-w-0"><p className="text-sm font-medium line-clamp-2">{s.result.category}</p><p className="text-xs text-muted">{s.crop} · {s.zoneName} · {ago(s.createdAt)}</p></div>
              </button>
            ))}
          </div>
          {cur && <Review s={cur} onDone={() => { pending.reload(true); all.reload(true); }} />}
        </div>
      )}
      <h2 className="font-display text-3xl mt-10 mb-3">Consultations</h2>
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <div className="space-y-2">
          {clist.length === 0 && <Card><Empty title="No consultations" /></Card>}
          {clist.map((c) => (
            <button key={c.id} onClick={() => setSelC(c.id)} className={cx("w-full text-left rounded-2xl border p-3.5", curC?.id === c.id ? "border-leaf bg-leaf/5" : "border-line bg-card")}>
              <p className="text-sm font-medium line-clamp-1">{c.subject}</p>
              <p className="text-xs text-muted">{c.farmerName} · {c.status.replace("_", " ")}</p>
            </button>
          ))}
        </div>
        {curC && <ConsultThread c={curC} onChange={() => cons.reload(true)} />}
      </div>
    </>
  );
}

function Review({ s, onDone }: { s: ScanRow; onDone: () => void }) {
  const [diag, setDiag] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (status: "approved" | "corrected") => {
    setBusy(true);
    try {
      await api(`/api/v1/ai/scans/${s.id}`, { method: "PATCH", body: { status, diagnosis: diag || undefined, note } });
      setDiag(""); setNote("");
      onDone();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };
  const r = s.result;
  return (
    <Card>
      <div className="grid md:grid-cols-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.thumbnail} alt="" className="w-full h-full max-h-96 object-cover rounded-tl-3xl md:rounded-bl-3xl" />
        <div>
          <CardHeader title={r.category} subtitle={`${s.crop} · ${s.zoneName}`} />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex flex-wrap gap-1.5"><DataTag kind={r.modelKind === "trained" ? "ai" : "heuristic"} /><Badge>Confidence {Math.round(r.confidence * 100)}%</Badge>{r.severity && <Badge>Severity {r.severity}</Badge>}</div>
            {s.notes && <p className="rounded-xl bg-soft p-3"><b>Farmer notes:</b> {s.notes}</p>}
            <p className="text-muted">Symptoms: {r.symptoms.join("; ") || "—"}</p>
            <p className="text-muted">Alternatives: {r.alternatives.map((a) => a.name).join(", ") || "—"}</p>
            <p className="text-xs text-muted">Colour features: green {Math.round(s.features.greenRatio * 100)}% · yellow {Math.round(s.features.yellowRatio * 100)}% · lesions {Math.round((s.features.brownRatio + s.features.darkSpotRatio) * 100)}%</p>
            <Field label="Diagnosis (optional)"><Input value={diag} onChange={(e) => setDiag(e.target.value)} placeholder="e.g. Early blight (suspected)" /></Field>
            <Field label="Guidance for the farmer"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Verification steps, low-input treatment, when to re-scan…" /></Field>
            <div className="flex gap-2">
              <Button onClick={() => submit("approved")} loading={busy} disabled={note.length < 3}><CheckCircle2 className="size-4" />Approve finding</Button>
              <Button variant="secondary" onClick={() => submit("corrected")} loading={busy} disabled={note.length < 3}><PencilLine className="size-4" />Correct</Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
