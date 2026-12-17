"use client";
import { Bot, CloudSun, HeartPulse, Microscope, Radio, Satellite, ScanLine, Droplets } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cx } from "../ui";

const TABS = [
  { id: "satellite", label: "Satellite", icon: Satellite, title: "Vegetation indices, zone by zone", body: "NDVI, NDRE and NDMI layers over the farm map with observation history and cloud-aware anomaly flags. Indices point to where to look; they are never treated as a diagnosis." },
  { id: "sensors", label: "Soil sensors", icon: Radio, title: "Live soil and micro-climate readings", body: "ESP32 nodes stream moisture, temperature, humidity, pH and EC. Every value is tagged Measured or Simulated, and offline devices are flagged immediately." },
  { id: "health", label: "Crop health", icon: HeartPulse, title: "An explainable score for every zone", body: "See which signals raised an alert, how confident the engine is, what data is missing, and the field checks that would confirm it." },
  { id: "scanner", label: "Leaf scanner", icon: ScanLine, title: "Photo checks that know their limits", body: "Image quality is checked on the device, visible symptom patterns are described with confidence, and anything uncertain goes to an expert." },
  { id: "weather", label: "Weather", icon: CloudSun, title: "Forecasts turned into decisions", body: "Heat stress, fungal-favourable humidity and rain timing translated into what it means for each crop this week." },
  { id: "irrigation", label: "Irrigation", icon: Droplets, title: "Water only where it is needed", body: "Zone-level suggestions from soil moisture against crop thresholds, deferred automatically when rain is forecast." },
  { id: "assistant", label: "Assistant", icon: Bot, title: "Ask about your farm, in your language", body: "Answers grounded in your own zone data, with voice input and read-aloud. The assistant says plainly when data is missing or simulated." },
  { id: "expert", label: "Expert review", icon: Microscope, title: "Humans in the loop", body: "Agronomists review AI findings, correct diagnoses and reply to farmers. Only reviewed results carry the Expert verified badge." },
] as const;

export function ProductGallery() {
  const [i, setI] = useState(0);
  const tab = TABS[i];
  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr] items-start">
      <div role="tablist" aria-label="Platform modules" className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
        {TABS.map((t, k) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={k === i}
            onClick={() => setI(k)}
            className={cx("flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-left transition", k === i ? "bg-forest text-cream shadow-lg dark:bg-lime dark:text-forest" : "hover:bg-soft")}
          >
            <t.icon className="size-5 shrink-0" />
            <span className="font-medium whitespace-nowrap">{t.label}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" className="min-w-0">
        <div className="overflow-hidden rounded-[24px] border border-line bg-card shadow-2xl">
          <div className="flex items-center gap-1.5 border-b border-line bg-soft px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-red-400" /><span className="size-2.5 rounded-full bg-amber-400" /><span className="size-2.5 rounded-full bg-green-500" />
            <span className="ml-3 truncate font-mono text-[11px] text-muted">agrisentinel / dashboard / {tab.id}</span>
          </div>
          <Image key={tab.id} src={`/media/${tab.id}.jpg`} alt={`${tab.label} screen of the AgriSentinel dashboard`} width={2160} height={1350} sizes="(min-width: 1024px) 860px, 100vw" className="block h-auto w-full animate-[fadein_.5s_ease]" />
        </div>
        <div className="mt-5 max-w-2xl">
          <p className="text-xl font-semibold">{tab.title}</p>
          <p className="mt-1.5 text-muted">{tab.body}</p>
        </div>
      </div>
    </div>
  );
}
