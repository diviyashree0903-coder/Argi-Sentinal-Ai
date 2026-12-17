"use client";
import { useT } from "@/components/i18n";
import { FlaskConical, TestTube } from "lucide-react";
import { NeedFarm } from "@/components/app-shell";
import { Badge, Card, CardHeader, DataTag, ErrorState, PageHeader, Skeleton } from "@/components/ui";
import { useApi } from "@/lib/client";
import type { Intel } from "@/lib/client-types";
import { CROPS } from "@/lib/knowledge";

export default function NutrientsPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="violet"><FlaskConical className="size-3" />Soil fertility</Badge>} title={t("page.nutrients.title")} subtitle={t("page.nutrients.subtitle")} />
      <NeedFarm>{(farm) => <Body farmId={farm.id} />}</NeedFarm>
    </>
  );
}

function Body({ farmId }: { farmId: string }) {
  const q = useApi<Intel>(`/api/v1/farms/${farmId}/intel`);
  if (q.error) return <ErrorState message={q.error} retry={() => q.reload()} />;
  if (!q.data) return <Skeleton className="h-80" />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {q.data.zones.map((z) => {
        const p = CROPS[z.crop] ?? CROPS.Tomato;
        const ph = z.reading && !Number.isNaN(z.reading.ph) ? z.reading.ph : null;
        const ec = z.reading && !Number.isNaN(z.reading.ec) ? z.reading.ec : null;
        const n = z.assessment.signals.nutrient;
        const phOut = ph != null && (ph < p.ph[0] || ph > p.ph[1]);
        return (
          <Card key={z.id}>
            <CardHeader title={`${z.name} · ${z.crop}`} subtitle={z.stage} action={<Badge tone={n >= 0.5 ? "orange" : n >= 0.3 ? "amber" : "green"}>{n >= 0.3 ? "Nutrient stress suspected" : "No suspicion"}</Badge>} />
            <div className="p-5 grid grid-cols-3 gap-3 text-center">
              <Metric label="NDRE" value={z.satellite.ndre?.toFixed(2) ?? "—"} note="< 0.28 flags" tag={z.satellite.source === "sentinel-2" ? "satellite" : "demo"} />
              <Metric label="Soil pH" value={ph?.toFixed(1) ?? "—"} note={`target ${p.ph[0]}–${p.ph[1]}`} warn={phOut} tag={z.reading?.origin === "measured" ? "measured" : "simulated"} />
              <Metric label="EC dS/m" value={ec?.toFixed(2) ?? "—"} note="salinity proxy" tag={z.reading?.origin === "measured" ? "measured" : "simulated"} />
            </div>
            <div className="px-5 pb-5 space-y-2 text-sm">
              {z.assessment.factors.filter((f) => f.stress === "nutrient").map((f) => <p key={f.key} className="text-muted">• {f.explanation}</p>)}
              {phOut && <p className="text-muted">• pH outside the crop range can lock up nutrients even when they are present in the soil.</p>}
              <div className="rounded-xl bg-soft p-3 flex gap-2"><TestTube className="size-4 shrink-0 mt-0.5 text-leaf" /><span>{n >= 0.3 ? "Collect a composite soil sample (10–15 cores, 0–15 cm) from this zone for N-P-K, pH and micronutrient testing. Apply fertilizer per lab and extension recommendations." : "No action needed. Re-test soil once per season."}</span></div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function Metric({ label, value, note, warn, tag }: { label: string; value: string; note: string; warn?: boolean; tag: "satellite" | "demo" | "measured" | "simulated" }) {
  return (
    <div className="rounded-2xl border border-line p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-2xl font-semibold tabular-nums ${warn ? "text-orange" : ""}`}>{value}</p>
      <p className="text-[11px] text-muted">{note}</p>
      <div className="mt-1"><DataTag kind={tag} /></div>
    </div>
  );
}
