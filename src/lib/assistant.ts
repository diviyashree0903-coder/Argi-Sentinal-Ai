import "server-only";
import type { ZoneSnapshot } from "./conditions";
import { labelStress } from "./conditions";
import { outbreakRisk } from "./engine";
import { crop } from "./knowledge";
import type { Farm } from "./types";
import type { Weather } from "./weather";

/**
 * Grounded farm assistant (MVP): intent rules over the farm's live data.
 * It only states readings that exist and says when data is missing or simulated.
 * An LLM can be plugged in behind the same interface for free-form, fully
 * translated answers.
 */
const T: Record<string, { intro: string; note: string; uncertain: string }> = {
  en: { intro: "", note: "", uncertain: "I'm not certain — please verify in the field." },
  ta: { intro: "வணக்கம்! உங்கள் பண்ணை தரவின் அடிப்படையில்:", note: "(முழு மொழிபெயர்ப்புக்கு LLM இணைப்பு தேவை; விவரங்கள் ஆங்கிலத்தில்)", uncertain: "உறுதியாக தெரியவில்லை — வயலில் சரிபார்க்கவும்." },
  kn: { intro: "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಜಮೀನಿನ ಡೇಟಾ ಆಧರಿಸಿ:", note: "(ಪೂರ್ಣ ಅನುವಾದಕ್ಕೆ LLM ಸಂಪರ್ಕ ಬೇಕು; ವಿವರಗಳು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ)", uncertain: "ಖಚಿತವಿಲ್ಲ — ಹೊಲದಲ್ಲಿ ಪರಿಶೀಲಿಸಿ." },
  te: { intro: "నమస్కారం! మీ పొలం డేటా ఆధారంగా:", note: "(పూర్తి అనువాదానికి LLM అనుసంధానం అవసరం; వివరాలు ఆంగ్లంలో)", uncertain: "ఖచ్చితంగా తెలియదు — పొలంలో తనిఖీ చేయండి." },
  hi: { intro: "नमस्ते! आपके खेत के डेटा के आधार पर:", note: "(पूर्ण अनुवाद के लिए LLM एकीकरण आवश्यक है; विवरण अंग्रेज़ी में)", uncertain: "पक्का नहीं कह सकते — कृपया खेत में जाँच करें।" },
  ml: { intro: "നമസ്കാരം! നിങ്ങളുടെ കൃഷിയിടത്തിലെ ഡാറ്റ അനുസരിച്ച്:", note: "(പൂർണ്ണ വിവർത്തനത്തിന് LLM സംയോജനം ആവശ്യമാണ്; വിശദാംശങ്ങൾ ഇംഗ്ലീഷിൽ)", uncertain: "ഉറപ്പില്ല — വയലിൽ പരിശോധിക്കുക." },
};

function findZone(q: string, zones: ZoneSnapshot[]) {
  const m = q.match(/zone\s*([a-z0-9]+)/i);
  if (m) return zones.find((z) => z.zone.name.toLowerCase().endsWith(m[1].toLowerCase()));
  return zones.find((z) => q.toLowerCase().includes(z.zone.crop.toLowerCase()));
}

const pct = (v?: number | null) => (v == null ? "no data" : `${v.toFixed(0)}%`);
const tag = (z: ZoneSnapshot) => (z.reading?.origin === "measured" ? "measured" : z.reading ? "simulated sensor" : "no live sensor");

export function answer(q: string, lang: string, farm: Farm, zones: ZoneSnapshot[], weather: Weather): { text: string; sources: string[] } {
  const ql = q.toLowerCase();
  const tr = T[lang] ?? T.en;
  const out: string[] = [];
  const sources = new Set<string>();
  const wTag = weather.live ? "Open-Meteo forecast" : "simulated weather (demo)";

  if (/yellow|chloro|pale/.test(ql)) {
    const z = findZone(ql, zones);
    out.push("Yellowing leaves usually have one of these causes: nutrient deficiency (often nitrogen), water stress or waterlogging, viral infection spread by insects, or natural ageing of the lower leaves.");
    if (z) {
      const a = z.assessment;
      const p = crop(z.zone.crop);
      out.push(`In ${z.zone.name} (${z.zone.crop}): soil moisture is ${pct(z.inputs.soilMoisture?.value)} (${tag(z)}; target ${p.moisture[0]}–${p.moisture[1]}%), NDRE is ${z.inputs.ndre?.value?.toFixed(2) ?? "unavailable"} (${z.satellite.source === "sentinel-2" ? "Sentinel-2" : "demo satellite data"}).`);
      out.push(`The fusion engine currently rates this zone **${a.status}** with ${labelStress(a.stressType)} (confidence ${a.confidence.level}).`);
      sources.add("sensors").add("satellite").add("fusion engine");
    }
    out.push("Next steps: check whether yellowing starts on old leaves (often N, K, Mg) or new leaves (Fe, S); look for insects under leaves; take a leaf scan; and request a soil test before applying any fertilizer.");
  } else if (/irrigat|water|moisture|dry/.test(ql)) {
    const z = findZone(ql, zones);
    const list = z ? [z] : zones;
    const rain = weather.daily[0]?.rain ?? 0;
    for (const s of list) {
      const p = crop(s.zone.crop);
      const m = s.inputs.soilMoisture?.value;
      let verdict = "No live soil reading, so I can't say. Do a hand squeeze test at root depth.";
      if (m != null) verdict = m < p.moisture[0] ? (rain >= 10 ? `below target, but ${rain.toFixed(0)} mm of rain is forecast, so verify and consider waiting` : "below target: verify by hand, then irrigate this zone only") : m > p.moisture[1] ? "above target: skip irrigation" : "within target: no irrigation needed now";
      out.push(`• ${s.zone.name} (${s.zone.crop}): ${pct(m)} (${tag(s)}; target ${p.moisture[0]}–${p.moisture[1]}%): ${verdict}.`);
    }
    out.push(`Rain forecast next 24 h: ${rain.toFixed(1)} mm (${wTag}).`);
    sources.add("sensors").add("weather");
  } else if (/disease|risk|fung|blight|outbreak|week/.test(ql)) {
    const fc = weather.daily.map((d) => ({ temp: (d.tMax + d.tMin) / 2, humidity: d.humidity, rain: d.rain, wind: d.wind }));
    for (const s of zones) {
      const r = outbreakRisk({ crop: s.zone.crop, stage: s.zone.stage, forecast: fc, neighbourDisease: !!s.inputs.neighbourDisease, history: s.inputs.diseaseBoost ?? 0 });
      out.push(`• ${s.zone.name} (${s.zone.crop}): **${r.level}** estimated risk${r.drivers.length ? `, driven by ${r.drivers.join(", ")}` : ""}.${r.level !== "low" ? ` Watch for: ${r.likelyDiseases.slice(0, 2).join(", ")}.` : ""}`);
    }
    out.push(`These are risk estimates from a 7-day ${wTag} and zone conditions, not confirmed outbreaks.`);
    sources.add("weather").add("risk model");
  } else if (/inspect|attention|urgent|priority|which zone|worst/.test(ql)) {
    const ranked = [...zones].sort((a, b) => a.assessment.score - b.assessment.score);
    const top = ranked[0];
    if (top) {
      out.push(`Inspect **${top.zone.name} (${top.zone.crop})** first. Health score ${top.assessment.score}/100, ${labelStress(top.assessment.stressType)}.`);
      out.push("Why: " + top.assessment.factors.filter((f) => f.effect === "raises").slice(0, 3).map((f) => `${f.label} ${f.value}`).join("; ") + ".");
      if (top.assessment.verification[0]) out.push("First check: " + top.assessment.verification[0]);
      if (ranked[1]) out.push(`Then: ${ranked[1].zone.name} (${ranked[1].assessment.score}/100).`);
    }
    sources.add("fusion engine");
  } else if (/pesticide|spray|chemical|reduce|organic|ipm/.test(ql)) {
    const hot = zones.filter((z) => z.assessment.signals.disease >= 0.3 || z.assessment.signals.pest >= 0.3);
    out.push("To cut unnecessary pesticide use:");
    out.push("1. Treat only confirmed hotspots. Right now " + (hot.length ? `${hot.map((h) => h.zone.name).join(", ")} show elevated disease or pest signals, so inspect those first` : "no zone shows elevated disease or pest signals, so no spraying is indicated by the data") + ".");
    out.push("2. Verify with a leaf scan and expert review before any chemical decision.");
    out.push("3. Use IPM: monitoring traps, field sanitation, resistant varieties, crop rotation and natural enemies.");
    out.push("4. Avoid calendar spraying; use weather-based risk windows instead.");
    sources.add("fusion engine");
  } else if (/weather|rain|temperature|hot|forecast/.test(ql)) {
    const d0 = weather.daily[0];
    out.push(`Now: ${weather.current.temp.toFixed(1)}°C, ${weather.current.humidity}% humidity, wind ${weather.current.wind.toFixed(0)} km/h. Today: ${d0.tMin.toFixed(0)}–${d0.tMax.toFixed(0)}°C, ${d0.rain.toFixed(1)} mm rain (${d0.rainProb}% chance).`);
    const wet = weather.daily.filter((d) => d.rainProb >= 60).map((d) => d.date);
    if (wet.length) out.push(`Likely rain days: ${wet.join(", ")}. Plan irrigation and avoid spraying before rain.`);
    out.push(`Source: ${wTag}, updated ${new Date(weather.fetchedAt).toLocaleTimeString()}.`);
    sources.add("weather");
  } else {
    out.push(`Here's a summary of ${farm.name}:`);
    for (const s of zones) out.push(`• ${s.zone.name} (${s.zone.crop}): ${s.assessment.status}, score ${s.assessment.score}/100, ${labelStress(s.assessment.stressType)}.`);
    out.push("Ask me about irrigation, disease risk, yellowing leaves, which zone to inspect, or reducing pesticide use.");
    sources.add("fusion engine");
  }

  if (zones.some((z) => z.assessment.simulatedInputs)) out.push("_Note: some inputs are simulated demo data._");
  if (zones.some((z) => z.assessment.confidence.level === "low")) out.push(tr.uncertain);
  const text = [tr.intro, tr.note, ...out].filter(Boolean).join("\n\n");
  return { text, sources: [...sources] };
}
