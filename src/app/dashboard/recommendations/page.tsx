"use client";
import { useT } from "@/components/i18n";
import { Check, Leaf, RotateCcw, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { NeedFarm } from "@/components/app-shell";
import { Badge, Button, Card, cx, Empty, ErrorState, Input, PageHeader, PriorityBadge, Skeleton } from "@/components/ui";
import { api, fmtDate, useApi } from "@/lib/client";
import type { Recommendation } from "@/lib/types";

type Rec = Recommendation & { zoneName?: string };

export default function RecsPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="lime"><Sparkles className="size-3" />Precision interventions</Badge>} title={t("page.recommendations.title")} subtitle={t("page.recommendations.subtitle")} />
      <NeedFarm>{(farm) => <Body farmId={farm.id} />}</NeedFarm>
    </>
  );
}

function Body({ farmId }: { farmId: string }) {
  const q = useApi<{ recommendations: Rec[] }>(`/api/v1/recommendations?farmId=${farmId}`, { poll: 30000 });
  const [tab, setTab] = useState<"open" | "done" | "dismissed">("open");
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [water, setWater] = useState("");
  if (q.error) return <ErrorState message={q.error} retry={() => q.reload()} />;
  const all = q.data?.recommendations ?? [];
  const list = all.filter((r) => r.status === tab);
  const update = async (r: Rec, status: Rec["status"]) => {
    await api(`/api/v1/recommendations/${r.id}`, { method: "PATCH", body: { status, recoveryNote: note || undefined, waterLitres: water ? +water : undefined } });
    setNoteFor(null); setNote(""); setWater("");
    q.reload(true);
  };
  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-full border border-line bg-card p-1">
        {(["open", "done", "dismissed"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx("rounded-full px-4 h-8 text-sm capitalize", tab === t ? "bg-forest text-cream dark:bg-lime dark:text-forest" : "text-muted")}>{t} <span className="opacity-70">({all.filter((r) => r.status === t).length})</span></button>
        ))}
      </div>
      {q.loading && !q.data ? <Skeleton className="h-64" /> : list.length === 0 ? <Card><Empty icon={<Leaf className="size-5" />} title={tab === "open" ? "Nothing to do right now" : "Nothing here yet"} /></Card> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge p={r.priority} />
                <Badge>{r.zoneName}</Badge>
                <Badge tone={r.source === "expert" ? "green" : "violet"}>{r.source === "expert" ? "Expert" : "Engine"}</Badge>
                <Badge>cost: {r.cost}</Badge>
                <span className="ml-auto text-xs text-muted">{fmtDate(r.createdAt)}</span>
              </div>
              <h3 className="font-semibold mt-3">{r.title}</h3>
              <p className="text-sm text-muted mt-1">{r.detail}</p>
              {r.recoveryNote && <p className="text-sm mt-3 rounded-xl bg-leaf/10 p-3"><b>Outcome:</b> {r.recoveryNote}</p>}
              {r.status === "open" && (noteFor === r.id ? (
                <div className="mt-4 space-y-2">
                  <Input placeholder="What did you do / observe? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
                  {r.category === "irrigation" && <Input type="number" placeholder="Water applied (litres, optional)" value={water} onChange={(e) => setWater(e.target.value)} />}
                  <div className="flex gap-2"><Button size="sm" onClick={() => update(r, "done")}><Check className="size-3.5" />Save as completed</Button><Button size="sm" variant="ghost" onClick={() => setNoteFor(null)}>Cancel</Button></div>
                </div>
              ) : (
                <div className="mt-4 flex gap-2">
                  <Button size="sm" onClick={() => setNoteFor(r.id)}><Check className="size-3.5" />Mark completed</Button>
                  <Button size="sm" variant="ghost" onClick={() => update(r, "dismissed")}><X className="size-3.5" />Dismiss</Button>
                </div>
              ))}
              {r.status !== "open" && <Button size="sm" variant="ghost" className="mt-3" onClick={() => update(r, "open")}><RotateCcw className="size-3.5" />Reopen</Button>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
