import "server-only";
import { crop } from "./knowledge";
import type { ScanFeatures, ScanResult } from "./types";

/**
 * Demo leaf-image classifier.
 *
 * Without a trained MobileNetV3/EfficientNet checkpoint, this MVP uses colour
 * statistics computed in the browser (foliage coverage, chlorotic/necrotic pixel
 * shares, sharpness) to describe *visible symptom patterns* only. It never names
 * a specific disease as the answer: crop-specific diseases appear only as
 * alternatives to verify. Set AI_SERVICE_URL to route images to a real model.
 */
export const HEURISTIC_VERSION = "leaf-heuristic-0.3 (demo)";

export function classifyHeuristic(f: ScanFeatures, cropName: string): ScanResult {
  const p = crop(cropName);
  const quality: string[] = [];
  if (Math.min(f.width, f.height) < 224) quality.push("Image resolution is too low (min 224 px)");
  if (f.brightness < 45) quality.push("Image is too dark");
  if (f.brightness > 225) quality.push("Image is over-exposed");
  if (f.sharpness < 40) quality.push("Image looks blurred – hold the camera steady");
  if (f.plantCoverage < 0.2) quality.push("Leaf fills too little of the frame – move closer");

  const base = { modelVersion: HEURISTIC_VERSION, modelKind: "heuristic-demo" as const, qualityIssues: quality };
  const uncertain = (reason: string): ScanResult => ({
    ...base,
    status: "uncertain",
    category: "Uncertain result",
    stressType: "unknown",
    confidence: 0.2,
    severity: null,
    symptoms: [],
    possibleCauses: [reason],
    alternatives: [],
    nextSteps: ["Retake the photo in daylight, with one leaf filling most of the frame", "Photograph both sides of the leaf", "Ask an expert to review if symptoms persist"],
    prevention: [],
  });
  if (quality.length) return uncertain("Image quality is not sufficient for analysis");

  const lesion = f.brownRatio + f.darkSpotRatio;
  const chlor = f.yellowRatio;
  const healthyShare = f.greenRatio;
  const lesionS = Math.min(1, lesion / 0.12);
  const chlorS = Math.min(1, chlor / 0.2);

  const fungal = p.diseases.filter((d) => d.type === "fungal" || d.type === "bacterial");
  const viral = p.diseases.filter((d) => d.type === "viral");
  const pests = p.diseases.filter((d) => d.type === "pest");

  if (lesionS < 0.25 && chlorS < 0.25 && healthyShare > 0.55) {
    return {
      ...base,
      status: "ok",
      category: "No visible symptoms detected",
      stressType: "healthy",
      confidence: Math.round((0.5 + 0.2 * healthyShare) * 100) / 100,
      severity: "none",
      symptoms: ["Mostly uniform green foliage", "No significant spotting or yellowing detected"],
      possibleCauses: [],
      alternatives: [],
      nextSteps: ["Continue routine monitoring", "Early infections can be invisible in RGB photos — keep watching zone sensor and satellite signals"],
      prevention: ["Maintain field sanitation", "Avoid overhead irrigation late in the day"],
    };
  }

  const sev = (v: number): ScanResult["severity"] => (v > 0.7 ? "high" : v > 0.4 ? "moderate" : "low");
  if (lesionS >= chlorS) {
    const conf = Math.round(Math.min(0.62, 0.35 + lesionS * 0.3) * 100) / 100;
    if (conf < 0.4) return uncertain("Symptoms are faint; the model is not confident");
    return {
      ...base,
      status: "ok",
      category: "Lesion / spotting pattern — possible fungal or bacterial leaf disease",
      stressType: "disease",
      confidence: conf,
      severity: sev(lesionS),
      symptoms: ["Brown or dark necrotic spots", chlor > 0.05 ? "Yellowing around lesions" : "Little surrounding yellowing"],
      possibleCauses: ["Fungal leaf spot or blight (often after humid, wet weather)", "Bacterial leaf spot", "Insect feeding damage or sun scorch"],
      alternatives: [...fungal, ...pests].slice(0, 4).map((d) => ({ name: d.name, note: d.signs })),
      nextSteps: ["Inspect 10–20 plants across the zone to estimate spread", "Remove and destroy heavily affected leaves", "Request expert verification before any chemical treatment"],
      prevention: ["Improve airflow (spacing, pruning)", "Water at the base, in the morning", "Rotate crops and use resistant varieties"],
    };
  }
  const conf = Math.round(Math.min(0.55, 0.3 + chlorS * 0.3) * 100) / 100;
  if (conf < 0.4) return uncertain("Yellowing is faint; the model is not confident");
  return {
    ...base,
    status: "ok",
    category: "Chlorosis (yellowing) pattern — possible nutrient, water or viral stress",
    stressType: "nutrient",
    confidence: conf,
    severity: sev(chlorS),
    symptoms: ["Yellowing leaf tissue", lesion > 0.03 ? "Some necrotic areas" : "Few lesions"],
    possibleCauses: ["Nitrogen or other nutrient deficiency (confirm with soil test)", "Water stress or waterlogging", "Viral infection spread by insects", "Natural ageing of lower leaves"],
    alternatives: [...viral, ...pests].slice(0, 3).map((d) => ({ name: d.name, note: d.signs })).concat([{ name: "Nutrient deficiency", note: "Check whether yellowing starts on old (N, K, Mg) or new (Fe, S) leaves" }]),
    nextSteps: ["Check soil moisture in this zone", "Request a soil test before applying fertilizer", "Look for insects on leaf undersides"],
    prevention: ["Balanced fertilization based on soil tests", "Control insect vectors with IPM practices"],
  };
}

export async function classify(f: ScanFeatures, cropName: string, imageDataUrl?: string): Promise<ScanResult> {
  const url = process.env.AI_SERVICE_URL;
  if (url && imageDataUrl) {
    try {
      const res = await fetch(url.replace(/\/$/, "") + "/predict", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ crop: cropName, image: imageDataUrl }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const j = (await res.json()) as ScanResult;
        return { ...j, modelKind: "trained" };
      }
    } catch {
      // fall back to heuristic
    }
  }
  return classifyHeuristic(f, cropName);
}
