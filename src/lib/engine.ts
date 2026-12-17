/**
 * Explainable rule-based multi-source stress fusion engine (MVP).
 *
 * Implements the `StressModel` interface so a validated ML model can replace it
 * later without changing callers. Every output carries the factors that drove it,
 * the data that was missing, and the verification steps a farmer should take.
 * A vegetation index alone is never treated as proof of a specific cause.
 */
import { crop } from "./knowledge";
import type { StressType } from "./types";

export type Origin = "measured" | "simulated" | "satellite-demo" | "satellite" | "forecast" | "ai-scan" | "manual";

export interface Signal {
  value: number;
  origin: Origin;
}

export interface ZoneInputs {
  zoneId: string;
  zoneName: string;
  crop: string;
  stage: string;
  soilMoisture?: Signal | null;
  soilTemp?: Signal | null;
  airTemp?: Signal | null;
  humidity?: Signal | null;
  ph?: Signal | null;
  ec?: Signal | null;
  rainfall24h?: Signal | null; // forecast mm
  ndvi?: Signal | null;
  ndre?: Signal | null;
  ndmi?: Signal | null;
  ndviChange?: number | null; // vs previous clear observation
  scan?: { stressType: StressType; confidence: number; status: "ok" | "uncertain"; reviewed: boolean } | null;
  neighbourDisease?: boolean;
  diseaseBoost?: number; // from scenario / historical observations
  recovery?: number;
}

export type ZoneStatus = "healthy" | "watch" | "high" | "critical" | "insufficient";

export interface Factor {
  key: string;
  label: string;
  value: string;
  origin: Origin | "derived";
  effect: "raises" | "lowers" | "neutral";
  stress: StressType;
  weight: number; // 0..1 contribution
  explanation: string;
}

export interface Intervention {
  key: string;
  title: string;
  detail: string;
  category: "inspect" | "irrigation" | "nutrient" | "disease" | "pest" | "monitor" | "expert" | "heat";
  priority: "low" | "medium" | "high" | "critical";
  cost: "none" | "low" | "medium";
}

export interface Assessment {
  zoneId: string;
  zoneName: string;
  crop: string;
  score: number;
  status: ZoneStatus;
  stressType: StressType;
  probability: number;
  signals: Record<"water" | "disease" | "nutrient" | "heat" | "pest", number>;
  confidence: { level: "low" | "medium" | "high"; value: number };
  factors: Factor[];
  missing: string[];
  verification: string[];
  interventions: Intervention[];
  simulatedInputs: boolean;
  engine: string;
}

export interface StressModel {
  version: string;
  assess(input: ZoneInputs): Assessment;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const r2 = (v: number) => Math.round(v * 100) / 100;

export const ruleEngine: StressModel = {
  version: "fusion-rules-1.0",
  assess(i: ZoneInputs): Assessment {
    const p = crop(i.crop);
    const factors: Factor[] = [];
    const missing: string[] = [];
    const s = { water: 0, disease: 0, nutrient: 0, heat: 0, pest: 0 };
    const need = (sig: Signal | null | undefined, label: string) => {
      if (!sig) missing.push(label);
      return sig ?? null;
    };

    const m = need(i.soilMoisture, "Soil moisture sensor");
    const t = need(i.airTemp, "Air temperature");
    const h = need(i.humidity, "Relative humidity");
    const ph = need(i.ph, "Soil pH");
    const ndvi = need(i.ndvi, "NDVI (satellite)");
    const ndre = need(i.ndre, "NDRE (satellite)");
    const ndmi = need(i.ndmi, "NDMI (satellite)");
    const rain = i.rainfall24h ?? null;
    if (!rain) missing.push("Rainfall forecast");
    if (!i.scan) missing.push("Recent leaf scan");

    // ---- Water stress
    if (m) {
      const [lo, hi] = p.moisture;
      if (m.value < lo) {
        const w = clamp((lo - m.value) / (lo * 0.5));
        s.water += 0.65 * w;
        factors.push({ key: "moisture", label: "Soil moisture", value: `${m.value.toFixed(0)}%`, origin: m.origin, effect: "raises", stress: "water", weight: r2(0.65 * w), explanation: `Below the ${lo}–${hi}% comfort band configured for ${p.name}.` });
      } else if (m.value > hi + 15) {
        s.disease += 0.1;
        factors.push({ key: "moisture", label: "Soil moisture", value: `${m.value.toFixed(0)}%`, origin: m.origin, effect: "raises", stress: "disease", weight: 0.1, explanation: "Waterlogged root zone can favour root rots and nutrient loss." });
      } else {
        factors.push({ key: "moisture", label: "Soil moisture", value: `${m.value.toFixed(0)}%`, origin: m.origin, effect: "lowers", stress: "water", weight: 0, explanation: `Within the ${lo}–${hi}% band.` });
      }
    }
    if (ndmi && ndmi.value < 0.15) {
      const w = clamp((0.15 - ndmi.value) / 0.2);
      s.water += 0.3 * w;
      factors.push({ key: "ndmi", label: "NDMI (canopy moisture)", value: ndmi.value.toFixed(2), origin: ndmi.origin, effect: "raises", stress: "water", weight: r2(0.3 * w), explanation: "Low canopy moisture index is consistent with, but not proof of, water deficit." });
    }
    if (rain && rain.value >= 10 && s.water > 0) {
      s.water *= 0.7;
      factors.push({ key: "rain", label: "Rain forecast (24 h)", value: `${rain.value.toFixed(0)} mm`, origin: rain.origin, effect: "lowers", stress: "water", weight: 0.1, explanation: "Expected rainfall may relieve moisture deficit; consider delaying irrigation." });
    }

    // ---- Heat stress
    if (t && t.value > p.heatMax) {
      const w = clamp((t.value - p.heatMax) / 6);
      s.heat += 0.7 * w;
      factors.push({ key: "heat", label: "Air temperature", value: `${t.value.toFixed(1)}°C`, origin: t.origin, effect: "raises", stress: "heat", weight: r2(0.7 * w), explanation: `Above the ${p.heatMax}°C heat threshold set for ${p.name}.` });
      if (s.water > 0.2) s.water += 0.1;
    }

    // ---- Disease-favourable conditions
    if (h && t) {
      const humid = h.value >= p.fungalHumidity;
      const warm = t.value >= p.fungalTemp[0] && t.value <= p.fungalTemp[1];
      if (humid && warm) {
        s.disease += 0.4;
        factors.push({ key: "fungal", label: "Humidity + temperature", value: `${h.value.toFixed(0)}% RH, ${t.value.toFixed(0)}°C`, origin: h.origin, effect: "raises", stress: "disease", weight: 0.4, explanation: "Conditions favour fungal infection. This is a risk condition, not a diagnosis." });
      } else if (humid) {
        s.disease += 0.15;
        factors.push({ key: "fungal", label: "Relative humidity", value: `${h.value.toFixed(0)}%`, origin: h.origin, effect: "raises", stress: "disease", weight: 0.15, explanation: "High humidity alone moderately raises leaf-wetness disease risk." });
      }
    }
    if (rain && rain.value >= 5 && s.disease > 0) {
      s.disease += 0.1;
      factors.push({ key: "rainDisease", label: "Rain forecast (24 h)", value: `${rain.value.toFixed(0)} mm`, origin: rain.origin, effect: "raises", stress: "disease", weight: 0.1, explanation: "Leaf wetness from rain extends infection windows." });
    }
    if (i.neighbourDisease) {
      s.disease += 0.15;
      factors.push({ key: "neighbour", label: "Adjacent zone", value: "disease flagged", origin: "derived", effect: "raises", stress: "disease", weight: 0.15, explanation: "A neighbouring zone has elevated disease indicators." });
    }
    if (i.diseaseBoost) {
      s.disease += 0.35 * i.diseaseBoost;
      factors.push({ key: "history", label: "Disease pressure", value: `${Math.round(i.diseaseBoost * 100)}%`, origin: "simulated", effect: "raises", stress: "disease", weight: r2(0.35 * i.diseaseBoost), explanation: "Recent observations in this area indicate elevated disease pressure." });
    }

    // ---- Nutrient suspicion (needs adequate water to separate from water stress)
    if (ndre && ndre.value < 0.28) {
      const waterOk = !m || m.value >= p.moisture[0];
      const w = clamp((0.28 - ndre.value) / 0.15);
      const contrib = (waterOk ? 0.45 : 0.15) * w;
      s.nutrient += contrib;
      factors.push({ key: "ndre", label: "NDRE (chlorophyll-related)", value: ndre.value.toFixed(2), origin: ndre.origin, effect: "raises", stress: "nutrient", weight: r2(contrib), explanation: waterOk ? "Low red-edge index with adequate moisture suggests possible nitrogen/chlorophyll limitation. Confirm with a soil or leaf test." : "Low red-edge index, but moisture is also low, so water stress may explain it." });
    }
    if (ph && (ph.value < p.ph[0] - 0.3 || ph.value > p.ph[1] + 0.3)) {
      s.nutrient += 0.2;
      factors.push({ key: "ph", label: "Soil pH", value: ph.value.toFixed(1), origin: ph.origin, effect: "raises", stress: "nutrient", weight: 0.2, explanation: `Outside the ${p.ph[0]}–${p.ph[1]} range; nutrient availability may be reduced.` });
    }

    // ---- Vegetation vigour
    if (ndvi) {
      const rel = ndvi.value / p.ndviHealthy;
      if (rel < 0.8) {
        factors.push({ key: "ndvi", label: "NDVI (vigour)", value: ndvi.value.toFixed(2), origin: ndvi.origin, effect: "raises", stress: "unknown", weight: r2(clamp(0.8 - rel) * 0.6), explanation: "Lower vigour than expected for this crop. NDVI shows that something is wrong, not what is wrong." });
      }
    }
    if (i.ndviChange != null && i.ndviChange < -0.06) {
      s.disease += 0.1;
      s.water += 0.05;
      factors.push({ key: "ndviDrop", label: "NDVI change", value: i.ndviChange.toFixed(2), origin: "derived", effect: "raises", stress: "unknown", weight: 0.15, explanation: "Vegetation index dropped since the previous clear observation: an anomaly worth inspecting." });
    }

    // ---- Leaf scan evidence
    if (i.scan && i.scan.status === "ok" && i.scan.stressType !== "healthy" && i.scan.stressType !== "unknown") {
      const key = i.scan.stressType as keyof typeof s;
      if (key in s) {
        const add = (i.scan.reviewed ? 0.5 : 0.3) * i.scan.confidence;
        s[key] += add;
        factors.push({ key: "scan", label: i.scan.reviewed ? "Leaf scan (expert-reviewed)" : "Leaf scan (AI, unreviewed)", value: i.scan.stressType, origin: "ai-scan", effect: "raises", stress: i.scan.stressType, weight: r2(add), explanation: "Visible symptoms detected in the most recent leaf image for this zone." });
      }
    }

    // ---- Recovery after interventions
    if (i.recovery) {
      for (const k of Object.keys(s) as (keyof typeof s)[]) s[k] *= 1 - 0.7 * i.recovery;
    }
    for (const k of Object.keys(s) as (keyof typeof s)[]) s[k] = r2(clamp(s[k]));

    // ---- Classification
    const ranked = (Object.entries(s) as [keyof typeof s, number][]).sort((a, b) => b[1] - a[1]);
    const [top, second] = ranked;
    const combined = 1 - ranked.reduce((acc, [, v]) => acc * (1 - v), 1);
    let stressType: StressType = "healthy";
    if (top[1] >= 0.3) stressType = second[1] >= 0.35 && top[1] - second[1] < 0.2 ? "mixed" : (top[0] as StressType);
    const ndviPenalty = ndvi ? clamp(1 - ndvi.value / p.ndviHealthy, 0, 0.5) * 30 : 0;
    let score = Math.round(clamp(1 - combined * 0.8, 0, 1) * 100 - ndviPenalty);
    score = Math.max(5, Math.min(98, score));

    const keyInputs = 7;
    const present = keyInputs - [m, t, h, ph, ndvi, ndre, ndmi].filter((x) => !x).length;
    const coverage = present / keyInputs;
    const simulatedInputs = [m, t, h, ph, ndvi, ndre, ndmi].some((x) => x && (x.origin === "simulated" || x.origin === "satellite-demo"));
    let confValue = 0.35 + 0.45 * coverage + (i.scan?.status === "ok" ? 0.1 : 0) + (i.scan?.reviewed ? 0.1 : 0);
    if (simulatedInputs) confValue -= 0.2;
    confValue = r2(clamp(confValue, 0.1, 0.95));

    let status: ZoneStatus = score >= 75 ? "healthy" : score >= 55 ? "watch" : score >= 35 ? "high" : "critical";
    if (coverage < 0.4) {
      status = "insufficient";
      stressType = "unknown";
    } else if (stressType === "healthy" && status !== "healthy") {
      stressType = "unknown";
    }

    // ---- Verification and interventions
    const verification: string[] = [];
    const interventions: Intervention[] = [];
    const prio = (v: number): Intervention["priority"] => (v >= 0.7 ? "critical" : v >= 0.5 ? "high" : v >= 0.3 ? "medium" : "low");

    if (s.water >= 0.3) {
      verification.push("Check root-zone moisture by hand (squeeze test) at 10–15 cm in two or three spots.");
      interventions.push({ key: "water-verify", title: `Verify moisture, then irrigate ${i.zoneName} only`, detail: rain && rain.value >= 10 ? "Rain is forecast within 24 h: confirm the deficit and consider waiting before irrigating." : "If dry soil is confirmed, irrigate this zone rather than the whole farm. Inspect drip lines and emitters for blockages.", category: "irrigation", priority: prio(s.water), cost: "low" });
    }
    if (s.disease >= 0.3) {
      verification.push("Walk the zone and inspect the lower and inner leaves for spots, lesions or mould. Photograph suspicious leaves with the AI scanner.");
      interventions.push({ key: "disease-inspect", title: `Inspect ${i.zoneName} for early disease symptoms`, detail: "Remove and destroy clearly infected leaves. Improve airflow and avoid overhead irrigation in the evening. Treat only confirmed hotspots, after expert advice.", category: "disease", priority: prio(s.disease), cost: "none" });
      interventions.push({ key: "disease-adjacent", title: "Monitor adjacent zones", detail: "Check zones next to this one during the next 3–5 days so any spread is caught early.", category: "monitor", priority: "medium", cost: "none" });
    }
    if (s.nutrient >= 0.3) {
      verification.push("Collect a soil sample (or a leaf tissue sample) for laboratory testing before applying any fertilizer.");
      interventions.push({ key: "nutrient-test", title: `Request soil test for ${i.zoneName}`, detail: "Suspected nutrient limitation. Base fertilizer choice and quantity on soil-test results and local extension advice, not on the vegetation index alone.", category: "nutrient", priority: prio(s.nutrient), cost: "low" });
    }
    if (s.heat >= 0.3) {
      interventions.push({ key: "heat", title: "Reduce heat stress exposure", detail: "Irrigate in early morning, keep mulch in place, and avoid spraying or field operations during peak afternoon heat.", category: "heat", priority: prio(s.heat), cost: "low" });
    }
    if (s.pest >= 0.3) {
      verification.push("Check leaf undersides and stems for insects, eggs or feeding damage; use sticky or pheromone traps for monitoring.");
      interventions.push({ key: "pest-ipm", title: "Use integrated pest management", detail: "Start with monitoring traps, encourage natural enemies, and consider targeted, approved control only above the economic threshold.", category: "pest", priority: prio(s.pest), cost: "low" });
    }
    if (status === "critical" || stressType === "mixed" || (stressType === "unknown" && status !== "healthy" && status !== "insufficient")) {
      interventions.push({ key: "expert", title: "Consult an agricultural expert", detail: "Signals are severe or ambiguous. Share scans and zone data with an expert for verification.", category: "expert", priority: status === "critical" ? "high" : "medium", cost: "none" });
    }
    if (status === "insufficient") {
      verification.push("Add a soil sensor or record a manual moisture check, and upload a leaf scan, to enable assessment.");
    }
    if (!i.scan && status !== "healthy") verification.push("Capture a leaf image with the AI scanner to add visual evidence.");

    return {
      zoneId: i.zoneId,
      zoneName: i.zoneName,
      crop: i.crop,
      score,
      status,
      stressType,
      probability: r2(combined),
      signals: s,
      confidence: { level: confValue >= 0.7 ? "high" : confValue >= 0.5 ? "medium" : "low", value: confValue },
      factors: factors.sort((a, b) => b.weight - a.weight),
      missing,
      verification,
      interventions,
      simulatedInputs,
      engine: this.version,
    };
  },
};

/** Outbreak risk estimate for a zone (explainable). Not a forecast of a confirmed outbreak. */
export function outbreakRisk(input: {
  crop: string;
  stage: string;
  forecast: { temp: number; humidity: number; rain: number; wind: number }[]; // daily
  neighbourDisease: boolean;
  history: number; // 0..1 historical disease pressure
}) {
  const p = crop(input.crop);
  const days = input.forecast.map((d) => {
    let r = 0;
    const why: string[] = [];
    if (d.humidity >= p.fungalHumidity) { r += 0.35; why.push("high humidity"); }
    if (d.temp >= p.fungalTemp[0] && d.temp <= p.fungalTemp[1]) { r += 0.2; why.push("favourable temperature"); }
    if (d.rain >= 5) { r += 0.15; why.push("rain / leaf wetness"); }
    if (input.neighbourDisease && d.wind >= 12) { r += 0.1; why.push("wind from affected zone"); }
    if (input.neighbourDisease) r += 0.1;
    r += 0.2 * input.history;
    if (/flower|fruit|heading|panicle|grain/i.test(input.stage)) { r += 0.05; why.push("susceptible growth stage"); }
    return { risk: r2(clamp(r)), why };
  });
  const peak = days.reduce((a, b) => (b.risk > a.risk ? b : a), { risk: 0, why: [] as string[] });
  const level = peak.risk >= 0.7 ? "high" : peak.risk >= 0.45 ? "moderate" : "low";
  return { days, peak: peak.risk, level, drivers: peak.why, likelyDiseases: p.diseases.filter((d) => d.type === "fungal").map((d) => d.name) };
}
