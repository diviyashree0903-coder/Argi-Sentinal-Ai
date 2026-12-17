"use client";
import { ArrowLeft, ArrowRight, Check, LocateFixed, Undo2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, Card, cx, Field, Input, Select, Skeleton, Toggle } from "@/components/ui";
import { api } from "@/lib/client";
import { CROP_NAMES, crop, LANGUAGES } from "@/lib/knowledge";

const FarmMap = dynamic(() => import("@/components/farm-map"), { ssr: false, loading: () => <Skeleton className="h-[420px]" /> });
const STEPS = ["Personal", "Farm", "Crop", "Mapping", "Preferences"];
const COLORS = ["#22c55e", "#0ea5e9", "#a855f7", "#f59e0b", "#ef4444", "#14b8a6"];

type LL = [number, number];

/** Split the boundary's bounding box into a grid of zones (rows × cols). */
function grid(boundary: LL[], n: number): LL[][] {
  const la = boundary.map((p) => p[0]), ln = boundary.map((p) => p[1]);
  const s = Math.min(...la), N = Math.max(...la), w = Math.min(...ln), e = Math.max(...ln);
  const cols = n === 1 ? 1 : 2, rows = Math.ceil(n / cols);
  const out: LL[][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols && out.length < n; c++) {
    const n1 = N - ((N - s) * r) / rows, s1 = N - ((N - s) * (r + 1)) / rows;
    const w1 = w + ((e - w) * c) / cols, e1 = w + ((e - w) * (c + 1)) / cols;
    out.push([[n1, w1], [n1, e1], [s1, e1], [s1, w1]]);
  }
  return out;
}

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [me, setMe] = useState({ name: "", mobile: "", language: "en", state: "", district: "" });
  const [farm, setFarm] = useState({ name: "", place: "", sizeAcres: "2", unit: "acres", irrigation: "Drip", soilType: "Red loam" });
  const [cropInfo, setCropInfo] = useState({ crop: "Tomato", variety: "", sowingDate: "", harvestDate: "", stage: "Vegetative" });
  const [center, setCenter] = useState<LL>([11.0168, 76.9558]);
  const [boundary, setBoundary] = useState<LL[]>([]);
  const [nZones, setNZones] = useState(4);
  const [zoneCrops, setZoneCrops] = useState<string[]>([]);
  const [prefs, setPrefs] = useState({ diseaseAlerts: true, weatherAlerts: true, irrigationReminders: true, nutrientMonitoring: true, lowBandwidth: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);

  useEffect(() => {
    api<{ user: { name: string; mobile?: string; language: string; state?: string; district?: string } }>("/api/v1/auth/me").then((r) => setMe({ name: r.user.name, mobile: r.user.mobile ?? "", language: r.user.language, state: r.user.state ?? "", district: r.user.district ?? "" })).catch(() => {});
  }, []);

  const zones = useMemo(() => (boundary.length >= 3 ? grid(boundary, nZones) : []), [boundary, nZones]);
  useEffect(() => setZoneCrops((z) => Array.from({ length: nZones }, (_, k) => z[k] ?? cropInfo.crop)), [nZones, cropInfo.crop]);

  const gps = () => {
    if (!navigator.geolocation) return setGpsMsg("GPS is not available in this browser.");
    setGpsMsg("Locating…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setCenter([p.coords.latitude, p.coords.longitude]); setGpsMsg(`Centered on your location (±${Math.round(p.coords.accuracy)} m). Now click the farm corners.`); },
      () => setGpsMsg("Couldn't get your location. Pan the map to your farm instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const quickBoundary = () => {
    // square sized from the declared farm area, centred on the map
    const acres = +farm.sizeAcres * (farm.unit === "hectares" ? 2.471 : 1);
    const side = Math.sqrt(acres * 4046.86); // metres
    const dLat = side / 2 / 111320, dLng = side / 2 / (111320 * Math.cos((center[0] * Math.PI) / 180));
    setBoundary([[center[0] + dLat, center[1] - dLng], [center[0] + dLat, center[1] + dLng], [center[0] - dLat, center[1] + dLng], [center[0] - dLat, center[1] - dLng]]);
  };

  const valid = [
    me.name.trim().length >= 2,
    farm.name.trim().length >= 2 && +farm.sizeAcres > 0,
    !!cropInfo.crop,
    boundary.length >= 3,
    true,
  ];

  const finish = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/v1/auth/me", { method: "PATCH", body: { ...me, preferences: prefs } });
      const la = boundary.map((p) => p[0]), ln = boundary.map((p) => p[1]);
      const r = await api<{ farm: { id: string } }>("/api/v1/farms", {
        body: {
          name: farm.name, place: farm.place, sizeAcres: +farm.sizeAcres, unit: farm.unit, irrigation: farm.irrigation, soilType: farm.soilType,
          location: { lat: (Math.min(...la) + Math.max(...la)) / 2, lng: (Math.min(...ln) + Math.max(...ln)) / 2 },
          boundary,
          zones: zones.map((poly, k) => ({ name: `Zone ${String.fromCharCode(65 + k)}`, crop: zoneCrops[k] ?? cropInfo.crop, variety: k === 0 ? cropInfo.variety || undefined : undefined, sowingDate: cropInfo.sowingDate || undefined, harvestDate: cropInfo.harvestDate || undefined, stage: zoneCrops[k] === cropInfo.crop ? cropInfo.stage : crop(zoneCrops[k]).stages[1], polygon: poly })),
        },
      });
      localStorage.setItem("as-farm", r.farm.id);
      localStorage.setItem("as-lowbw", prefs.lowBandwidth ? "1" : "0");
      router.push("/dashboard");
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between px-6 py-4 border-b border-line"><Logo href="/dashboard" /><ThemeToggle /></header>
      <div className="mx-auto max-w-4xl px-5 py-10">
        <p className="text-sm text-leaf font-medium">Step {step + 1} of 5</p>
        <h1 className="font-display text-5xl mt-1">Set up your farm</h1>
        <div className="mt-6 flex gap-2">
          {STEPS.map((s, k) => (
            <button key={s} onClick={() => k < step && setStep(k)} className="flex-1 text-left">
              <div className={cx("h-1.5 rounded-full transition", k <= step ? "bg-leaf" : "bg-line")} />
              <p className={cx("mt-2 text-xs", k === step ? "text-fg font-medium" : "text-muted")}>{s}</p>
            </button>
          ))}
        </div>

        <Card className="mt-8 p-6">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name"><Input value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} /></Field>
              <Field label="Mobile"><Input value={me.mobile} onChange={(e) => setMe({ ...me, mobile: e.target.value })} /></Field>
              <Field label="State"><Input value={me.state} onChange={(e) => setMe({ ...me, state: e.target.value })} /></Field>
              <Field label="District"><Input value={me.district} onChange={(e) => setMe({ ...me, district: e.target.value })} /></Field>
              <Field label="Preferred language"><Select value={me.language} onChange={(e) => setMe({ ...me, language: e.target.value })}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</Select></Field>
            </div>
          )}
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Farm name"><Input value={farm.name} onChange={(e) => setFarm({ ...farm, name: e.target.value })} placeholder="Green Valley Farm" /></Field>
              <Field label="Village / location"><Input value={farm.place} onChange={(e) => setFarm({ ...farm, place: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Farm size"><Input type="number" min={0.1} step={0.1} value={farm.sizeAcres} onChange={(e) => setFarm({ ...farm, sizeAcres: e.target.value })} /></Field>
                <Field label="Unit"><Select value={farm.unit} onChange={(e) => setFarm({ ...farm, unit: e.target.value })}><option value="acres">Acres</option><option value="hectares">Hectares</option></Select></Field>
              </div>
              <Field label="Irrigation type"><Select value={farm.irrigation} onChange={(e) => setFarm({ ...farm, irrigation: e.target.value })}>{["Drip", "Sprinkler", "Flood / furrow", "Rainfed", "Canal"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label="Soil type"><Select value={farm.soilType} onChange={(e) => setFarm({ ...farm, soilType: e.target.value })}>{["Red loam", "Black (vertisol)", "Alluvial", "Laterite", "Sandy", "Clay loam"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            </div>
          )}
          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Main crop"><Select value={cropInfo.crop} onChange={(e) => setCropInfo({ ...cropInfo, crop: e.target.value, stage: crop(e.target.value).stages[1] })}>{CROP_NAMES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Variety"><Input value={cropInfo.variety} onChange={(e) => setCropInfo({ ...cropInfo, variety: e.target.value })} /></Field>
              <Field label="Sowing date"><Input type="date" value={cropInfo.sowingDate} onChange={(e) => setCropInfo({ ...cropInfo, sowingDate: e.target.value })} /></Field>
              <Field label="Expected harvest"><Input type="date" value={cropInfo.harvestDate} onChange={(e) => setCropInfo({ ...cropInfo, harvestDate: e.target.value })} /></Field>
              <Field label="Current growth stage"><Select value={cropInfo.stage} onChange={(e) => setCropInfo({ ...cropInfo, stage: e.target.value })}>{crop(cropInfo.crop).stages.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={gps}><LocateFixed className="size-4" />Use my GPS location</Button>
                <Button variant="secondary" size="sm" onClick={quickBoundary}>Auto-draw from farm size</Button>
                <Button variant="ghost" size="sm" onClick={() => setBoundary(boundary.slice(0, -1))} disabled={!boundary.length}><Undo2 className="size-4" />Undo point</Button>
                <Button variant="ghost" size="sm" onClick={() => setBoundary([])} disabled={!boundary.length}>Clear</Button>
                <span className="ml-auto text-sm text-muted">{boundary.length} corner(s)</span>
              </div>
              {gpsMsg && <p className="text-xs text-muted">{gpsMsg}</p>}
              <p className="text-sm text-muted">Click the corners of your farm on the satellite map. The farm is then divided into monitoring zones you can assign crops to.</p>
              <FarmMap center={center} boundary={boundary.length >= 3 ? boundary : undefined} draft={boundary.length < 3 ? boundary : undefined} onMapClick={(p) => setBoundary([...boundary, p])} height={420} zoom={16}
                zones={zones.map((poly, k) => ({ id: String(k), name: `Zone ${String.fromCharCode(65 + k)}`, polygon: poly, color: COLORS[k % 6], label: zoneCrops[k] }))} fitKey={String(boundary.length >= 3 ? boundary.length : 0)} />
              {zones.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
                  <Field label="Monitoring zones"><Select value={nZones} onChange={(e) => setNZones(+e.target.value)}>{[1, 2, 3, 4, 6].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {zones.map((_, k) => (
                      <Field key={k} label={`Zone ${String.fromCharCode(65 + k)}`}>
                        <Select value={zoneCrops[k]} onChange={(e) => setZoneCrops(zoneCrops.map((c, j) => (j === k ? e.target.value : c)))} style={{ borderLeft: `4px solid ${COLORS[k % 6]}` }}>{CROP_NAMES.map((c) => <option key={c}>{c}</option>)}</Select>
                      </Field>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {step === 4 && (
            <div className="divide-y divide-line">
              <Toggle checked={prefs.diseaseAlerts} onChange={(v) => setPrefs({ ...prefs, diseaseAlerts: v })} label="Disease alerts" desc="Fungal-risk windows and suspected disease stress" />
              <Toggle checked={prefs.weatherAlerts} onChange={(v) => setPrefs({ ...prefs, weatherAlerts: v })} label="Weather alerts" desc="Heavy rain, heat stress and wind" />
              <Toggle checked={prefs.irrigationReminders} onChange={(v) => setPrefs({ ...prefs, irrigationReminders: v })} label="Irrigation reminders" desc="When a zone drops below its moisture threshold" />
              <Toggle checked={prefs.nutrientMonitoring} onChange={(v) => setPrefs({ ...prefs, nutrientMonitoring: v })} label="Nutrient monitoring" desc="Red-edge and pH screening, with soil-test prompts" />
              <Toggle checked={prefs.lowBandwidth} onChange={(v) => setPrefs({ ...prefs, lowBandwidth: v })} label="Low-bandwidth mode" desc="Smaller images and fewer animations" />
              <div className="pt-4"><Field label="Preferred language"><Select value={me.language} onChange={(e) => setMe({ ...me, language: e.target.value })}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</Select></Field></div>
            </div>
          )}
          {err && <p className="mt-4 rounded-xl bg-crit/10 p-3 text-sm text-red-700">{err}</p>}
          <div className="mt-8 flex justify-between">
            <Button variant="ghost" onClick={() => (step === 0 ? router.push("/dashboard") : setStep(step - 1))}><ArrowLeft className="size-4" />{step === 0 ? "Skip for now" : "Back"}</Button>
            {step < 4 ? <Button onClick={() => setStep(step + 1)} disabled={!valid[step]}>Continue<ArrowRight className="size-4" /></Button> : <Button onClick={finish} loading={busy} disabled={!valid.every(Boolean)}><Check className="size-4" />Start monitoring</Button>}
          </div>
        </Card>
      </div>
    </div>
  );
}
