"use client";
import { useT } from "@/components/i18n";
import { AlertCircle, Camera, CheckCircle2, CloudOff, GitCompare, ImagePlus, Loader2, ScanLine, ShieldCheck, Stethoscope, Upload, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { NeedFarm, useApp, type FarmWithZones } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, cx, DataTag, Empty, ErrorState, Field, PageHeader, Select, Skeleton, Textarea } from "@/components/ui";
import { api, ago, useApi } from "@/lib/client";
import { listQueue, prepareImage, queueScan, removeQueued } from "@/lib/image-features";
import { CROP_NAMES } from "@/lib/knowledge";
import type { Scan, ScanFeatures } from "@/lib/types";

type ScanRow = Scan & { zoneName?: string };

export default function ScannerPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader
        eyebrow={<Badge tone="violet">AI crop scanner</Badge>}
        title={t("page.scanner.title")}
        subtitle={t("page.scanner.subtitle")}
      />
      <NeedFarm>{(farm) => <Scanner farm={farm} />}</NeedFarm>
    </>
  );
}

function Scanner({ farm }: { farm: FarmWithZones }) {
  const { user, online } = useApp();
  const [zoneId, setZoneId] = useState(farm.zones[0]?.id ?? "");
  const zone = farm.zones.find((z) => z.id === zoneId);
  const [cropName, setCropName] = useState(zone?.crop ?? "Tomato");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [results, setResults] = useState<ScanRow[]>([]);
  const [queued, setQueued] = useState(0);
  const [compare, setCompare] = useState<string[]>([]);
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const history = useApi<{ scans: ScanRow[] }>(`/api/v1/ai/scans?farmId=${farm.id}`);
  const lowBw = !!user?.preferences?.lowBandwidth;

  useEffect(() => { if (zone) setCropName(zone.crop); }, [zone]);

  const refreshQueue = useCallback(() => listQueue().then((q) => setQueued(q.length)).catch(() => {}), []);
  const flush = useCallback(async () => {
    const q = await listQueue().catch(() => []);
    for (const item of q) {
      try {
        const { qid, queuedAt: _q, ...payload } = item;
        void _q;
        await api("/api/v1/ai/scan", { body: payload });
        await removeQueued(qid);
      } catch { break; }
    }
    refreshQueue();
    history.reload(true);
  }, [refreshQueue, history]);

  useEffect(() => {
    refreshQueue();
    const on = () => flush();
    addEventListener("online", on);
    return () => removeEventListener("online", on);
  }, [flush, refreshQueue]);

  const add = (list: FileList | null) => {
    if (!list) return;
    const next = [...files, ...Array.from(list).slice(0, 6 - files.length).map((file) => ({ file, preview: URL.createObjectURL(file) }))];
    setFiles(next);
  };

  const submit = async () => {
    if (!files.length || !zoneId) return;
    setBusy(true);
    setErr(null);
    const out: ScanRow[] = [];
    try {
      for (const f of files) {
        const { dataUrl, features } = await prepareImage(f.file, lowBw);
        const payload = { farmId: farm.id, zoneId, crop: cropName, notes: notes || undefined, image: dataUrl, features };
        if (!navigator.onLine) {
          await queueScan(payload);
          continue;
        }
        const r = await api<{ scan: Scan }>("/api/v1/ai/scan", { body: payload });
        out.push({ ...r.scan, zoneName: zone?.name });
      }
      setResults(out);
      setFiles([]);
      setNotes("");
      refreshQueue();
      history.reload(true);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const consult = async (s: ScanRow) => {
    await api("/api/v1/consultations", { body: { farmId: farm.id, zoneId: s.zoneId, scanId: s.id, subject: `Review ${s.crop} scan: ${s.result.category}`, message: `Please review my scan from ${s.zoneName ?? "my farm"}. ${s.notes ?? ""}` } });
    alert("Consultation requested. An expert will review this scan.");
  };

  const scans = history.data?.scans ?? [];
  const cmp = compare.map((id) => scans.find((s) => s.id === id)).filter(Boolean) as ScanRow[];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2 p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Zone">
              <Select value={zoneId} onChange={(e) => setZoneId(e.target.value)}>{farm.zones.map((z) => <option key={z.id} value={z.id}>{z.name} · {z.crop}</option>)}</Select>
            </Field>
            <Field label="Crop type">
              <Select value={cropName} onChange={(e) => setCropName(e.target.value)}>{CROP_NAMES.map((c) => <option key={c}>{c}</option>)}</Select>
            </Field>
          </div>
          <Field label="Field observations (optional)"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="e.g. spots appeared after rain, mostly on lower leaves" /></Field>
          <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => add(e.target.files)} />
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => add(e.target.files)} />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => camRef.current?.click()}><Camera className="size-4" />Use camera</Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload className="size-4" />Upload images</Button>
          </div>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}
            className="rounded-2xl border-2 border-dashed border-line p-4 min-h-32 grid place-items-center"
          >
            {files.length === 0 ? (
              <div className="text-center text-sm text-muted"><ImagePlus className="size-6 mx-auto mb-2" />Drop up to 6 leaf images here<br /><span className="text-xs">One leaf filling the frame, in daylight, both sides if possible</span></div>
            ) : (
              <div className="grid grid-cols-3 gap-2 w-full">
                {files.map((f, k) => (
                  <div key={k} className="relative aspect-square">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.preview} alt="" className="size-full rounded-xl object-cover" />
                    <button onClick={() => setFiles(files.filter((_, j) => j !== k))} className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white" aria-label="Remove"><X className="size-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {err && <ErrorState message={err} />}
          <Button className="w-full" size="lg" onClick={submit} loading={busy} disabled={!files.length}>
            <ScanLine className="size-4" />{online ? `Analyse ${files.length || ""} image${files.length === 1 ? "" : "s"}` : "Save to offline queue"}
          </Button>
          {!online && <p className="text-xs text-muted flex gap-1.5"><CloudOff className="size-3.5" />AI analysis needs an internet connection. Images are compressed and queued on this device.</p>}
          {queued > 0 && <div className="rounded-xl bg-warn/10 p-3 text-xs flex items-center justify-between">{queued} scan(s) waiting to upload<Button size="sm" variant="secondary" onClick={flush} disabled={!online}>Sync now</Button></div>}
          <p className="text-[11px] text-muted">Images are compressed on your device{lowBw ? " (low-bandwidth mode)" : ""} before upload. Supported crops: {CROP_NAMES.join(", ")}.</p>
        </Card>

        <div className="lg:col-span-3 space-y-4">
          {busy && <Card className="p-8 text-center"><Loader2 className="size-8 animate-spin mx-auto text-leaf" /><p className="mt-3 text-sm text-muted">Analysing image quality and symptom patterns…</p></Card>}
          {!busy && results.length === 0 && (
            <Card className="relative overflow-hidden p-8 min-h-80 grid place-items-center bg-forest text-cream border-forest">
              <div className="absolute inset-x-8 top-8 bottom-8 rounded-2xl border border-lime/30" />
              <div className="absolute inset-x-8 top-8 h-1/2 bg-gradient-to-b from-lime/0 to-lime/20 animate-scan border-b border-lime" />
              <div className="relative text-center max-w-sm">
                <ScanLine className="size-10 mx-auto text-lime" />
                <p className="font-display text-3xl mt-3">Results appear here</p>
                <p className="text-sm text-cream/70 mt-2">You will see the symptom pattern, confidence, possible causes, alternative diagnoses and what to check next. Low-quality images return an uncertain result instead of a guess.</p>
              </div>
            </Card>
          )}
          {results.map((s) => <ResultCard key={s.id} s={s} onConsult={() => consult(s)} />)}
        </div>
      </div>

      <Card>
        <CardHeader title="Scan history" subtitle="Select two scans to compare" icon={<GitCompare className="size-4" />} action={compare.length === 2 && <Button size="sm" variant="ghost" onClick={() => setCompare([])}>Clear</Button>} />
        <div className="p-4">
          {history.loading ? <Skeleton className="h-32" /> : scans.length === 0 ? <Empty title="No scans yet" /> : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {scans.map((s) => {
                const on = compare.includes(s.id);
                return (
                  <button key={s.id} onClick={() => setCompare(on ? compare.filter((x) => x !== s.id) : [...compare, s.id].slice(-2))} className={cx("text-left rounded-2xl border p-3 transition", on ? "border-leaf ring-4 ring-leaf/15" : "border-line hover:border-leaf/40")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.thumbnail} alt="" className="aspect-video w-full rounded-xl object-cover bg-soft" />
                    <p className="mt-2 text-sm font-medium line-clamp-2">{s.result.category}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">{s.review ? <DataTag kind="reviewed" /> : <DataTag kind={s.result.modelKind === "trained" ? "ai" : "heuristic"} />}<Badge>{s.zoneName}</Badge><Badge>{ago(s.createdAt)}</Badge></div>
                  </button>
                );
              })}
            </div>
          )}
          {cmp.length === 2 && (
            <div className="mt-5 grid gap-4 md:grid-cols-2 rounded-3xl bg-soft p-4">
              {cmp.map((s) => (
                <div key={s.id} className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.thumbnail} alt="" className="aspect-video w-full rounded-xl object-cover" />
                  <p className="font-medium">{s.result.category}</p>
                  <FeatureBars f={s.features} />
                  <p className="text-xs text-muted">{new Date(s.createdAt).toLocaleString()} · confidence {Math.round(s.result.confidence * 100)}%</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function FeatureBars({ f }: { f: ScanFeatures }) {
  const rows: [string, number, string][] = [["Healthy green", f.greenRatio, "#22c55e"], ["Yellowing", f.yellowRatio, "#eab308"], ["Brown lesions", f.brownRatio, "#92400e"], ["Dark spots", f.darkSpotRatio, "#334155"]];
  return (
    <div className="space-y-1.5">
      {rows.map(([l, v, c]) => (
        <div key={l} className="flex items-center gap-2 text-xs">
          <span className="w-24 text-muted">{l}</span>
          <div className="flex-1 h-1.5 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.min(100, v * 100)}%`, background: c }} /></div>
          <span className="w-10 text-right tabular-nums">{Math.round(v * 100)}%</span>
        </div>
      ))}
    </div>
  );
}

function ResultCard({ s, onConsult }: { s: ScanRow; onConsult: () => void }) {
  const r = s.result;
  const unc = r.status === "uncertain";
  return (
    <Card className="overflow-hidden">
      <div className="grid md:grid-cols-[220px_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.thumbnail} alt="Scanned leaf" className="h-full max-h-72 w-full object-cover bg-soft" />
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {unc ? <AlertCircle className="size-5 text-warn" /> : <CheckCircle2 className="size-5 text-leaf" />}
            <h3 className="font-semibold text-lg">{r.category}</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <DataTag kind={r.modelKind === "trained" ? "ai" : "heuristic"} />
            <Badge>Predicted crop: {s.crop}</Badge>
            <Badge tone={r.confidence >= 0.55 ? "green" : "amber"}>Confidence {Math.round(r.confidence * 100)}%</Badge>
            {r.severity && <Badge tone={r.severity === "high" ? "red" : r.severity === "moderate" ? "orange" : "grey"}>Severity: {r.severity}</Badge>}
            <Badge tone="violet">{r.modelVersion}</Badge>
          </div>
          {r.qualityIssues.length > 0 && <div className="rounded-xl bg-warn/10 p-3 text-sm"><b>Image quality:</b> {r.qualityIssues.join("; ")}.</div>}
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            {r.symptoms.length > 0 && <List title="Visible symptoms" items={r.symptoms} />}
            {r.possibleCauses.length > 0 && <List title="Possible causes" items={r.possibleCauses} />}
            {r.nextSteps.length > 0 && <List title="Recommended next steps" items={r.nextSteps} />}
            {r.prevention.length > 0 && <List title="Prevention" items={r.prevention} />}
          </div>
          {r.alternatives.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-muted mb-2">Alternative diagnoses to verify</p>
              <div className="grid gap-2 sm:grid-cols-2">{r.alternatives.map((a) => <div key={a.name} className="rounded-xl border border-line p-2.5 text-xs"><b className="text-sm">{a.name}</b><br /><span className="text-muted">{a.note}</span></div>)}</div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button size="sm" onClick={onConsult}><Stethoscope className="size-4" />Ask an expert to review</Button>
            {s.review && <Badge tone="green"><ShieldCheck className="size-3" />Reviewed by {s.review.expertName}</Badge>}
          </div>
          <p className="text-[11px] text-muted">The demo model reads colour patterns only. It does not confirm a specific disease. Verify in the field before acting.</p>
        </div>
      </div>
    </Card>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-muted mb-1.5">{title}</p>
      <ul className="space-y-1">{items.map((i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1 rounded-full bg-leaf shrink-0" />{i}</li>)}</ul>
    </div>
  );
}
