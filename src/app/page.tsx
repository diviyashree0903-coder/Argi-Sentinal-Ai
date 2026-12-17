import {
  ArrowRight, Bot, Bug, CloudSun, Coins, Cpu, Droplets, Eye, FlaskConical, HeartPulse, Layers, Leaf, Map, Microscope, Radio, Recycle, Satellite, ScanLine,
  ShieldCheck, Smartphone, Sprout, Stethoscope, TrendingDown, Users, WifiOff, Workflow,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { T } from "@/components/i18n";
import type { Key } from "@/lib/i18n";
import { ContactForm } from "@/components/landing/contact-form";
import { DemoButton } from "@/components/landing/demo-button";
import { HeroVisual } from "@/components/landing/hero-visual";
import { LanguageShowcase } from "@/components/landing/language-showcase";
import { ProductGallery } from "@/components/landing/product-gallery";
import { TourVideo } from "@/components/landing/tour-video";
import { Reveal } from "@/components/landing/reveal";
import { SiteHeader } from "@/components/landing/site-header";
import { Logo } from "@/components/logo";
import { CROP_NAMES } from "@/lib/knowledge";

const PROBLEMS = [
  { icon: Eye, t: "Delayed disease detection", d: "Symptoms are often noticed only after infection has spread across a field." },
  { icon: Droplets, t: "Water scarcity", d: "Uniform irrigation wastes water in zones that don't need it, while others stay dry." },
  { icon: FlaskConical, t: "Nutrient imbalance", d: "Deficiencies look like other stresses; guessing leads to over- or under-fertilising." },
  { icon: Bug, t: "Pest outbreaks", d: "Weather windows that favour pests and pathogens are easy to miss without data." },
  { icon: Recycle, t: "Excessive chemical use", d: "Calendar spraying treats whole farms when only patches are affected." },
  { icon: Coins, t: "Rising farming costs", d: "Inputs, labour and energy cost more each season for smallholders." },
  { icon: TrendingDown, t: "Crop yield losses", d: "Late, untargeted responses turn manageable stress into lost harvest." },
];

const LAYERS = [
  { icon: Satellite, t: "Satellite intelligence", d: "NDVI, NDRE and NDMI layers from Sentinel-2 show where vigour, chlorophyll or canopy moisture are changing.", span: "md:col-span-2" },
  { icon: ScanLine, t: "AI leaf scanning", d: "Photograph a leaf to describe visible symptoms, with an honest uncertain state." },
  { icon: Radio, t: "Soil monitoring", d: "ESP32 nodes stream moisture, temperature, pH and EC per zone." },
  { icon: CloudSun, t: "Weather forecasting", d: "Hourly and 7-day forecasts converted into heat, fungal and irrigation guidance." },
  { icon: Bug, t: "Risk prediction", d: "Explainable outbreak risk estimates from humidity, rain, wind, stage and neighbours." },
  { icon: Sprout, t: "Precision intervention", d: "Zone-level, low-input actions. Verify first, then treat only where needed.", span: "md:col-span-2" },
];

const STEPS = [
  { t: "landing.how.monitor" as Key, d: "Sensors, satellites and weather feed every zone continuously.", icon: Radio },
  { t: "landing.how.predict" as Key, d: "The fusion engine scores stress and estimates outbreak risk.", icon: Workflow },
  { t: "landing.how.verify" as Key, d: "Farmers check in the field with a leaf scan; experts review uncertain cases.", icon: Microscope },
  { t: "landing.how.intervene" as Key, d: "Targeted, low-cost actions for just the affected zone.", icon: Sprout },
  { t: "landing.how.recover" as Key, d: "Track recovery and water/chemical savings over time.", icon: HeartPulse },
];

const FEATURES = [
  { icon: Layers, t: "Crop digital twin", d: "Every farm zone has a live profile of soil, canopy and weather state." },
  { icon: Eye, t: "Explainable AI", d: "See exactly which signals raised a warning, and what data is missing." },
  { icon: Map, t: "Disease spread map", d: "Zone-level risk visualised over the next seven days." },
  { icon: Bot, t: "Voice AI assistant", d: "Ask in English, Tamil, Kannada, Telugu, Hindi or Malayalam." },
  { icon: Stethoscope, t: "Expert verification", d: "Human review of uncertain AI findings, with a visible badge." },
  { icon: WifiOff, t: "Offline-first PWA", d: "Cached dashboards and a queued scan upload for low connectivity." },
  { icon: Cpu, t: "Smart IoT simulator", d: "Demonstrate real-time monitoring without any hardware." },
  { icon: Coins, t: "Cost optimiser", d: "Estimate water and chemical savings with documented assumptions." },
];

const FAQ = [
  ["Can it detect disease before symptoms appear?", "Not from ordinary photos. RGB leaf images only show visible symptoms. Earlier warning comes from combining multispectral satellite indices, soil sensors and weather risk conditions, and even then it indicates potential stress that needs verification, not a confirmed diagnosis."],
  ["How accurate is the AI?", "The hackathon build uses a transparent heuristic for leaf images and a rule-based fusion engine. No accuracy figures are claimed: a trained model must be validated on local field data first. The platform is built so a validated model can replace either component."],
  ["Do I need sensors or a satellite subscription?", "No. Sentinel-2 imagery is free via Copernicus, the weather API is free, and the platform works with satellite and weather data alone. Low-cost ESP32 sensors add soil-level precision, and a virtual simulator is included for demos."],
  ["Will it tell me which pesticide or fertilizer to use?", "No dosage instructions are generated. Recommendations focus on verification, localized action and integrated pest management. Product and dose decisions should follow soil tests and qualified expert advice."],
  ["Does it work with poor connectivity?", "Yes. It installs as a PWA, caches your last dashboard, compresses images on the device, and queues scans until you're back online. AI analysis itself needs a connection."],
  ["Which languages are supported?", "The interface and assistant support English, Tamil, Kannada, Telugu, Hindi and Malayalam, including voice input where the browser supports it."],
];

export default function Landing() {
  return (
    <div id="top" className="overflow-x-clip">
      <SiteHeader />

      {/* HERO */}
      <section className="relative pt-32 pb-24 md:pt-40 md:pb-32">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_20%,rgba(163,230,53,.18),transparent),radial-gradient(50%_40%_at_10%_80%,rgba(34,197,94,.12),transparent)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-leaf" /><T k="landing.badge" />
              </span>
            </Reveal>
            <Reveal delay={80}>
              <h1 className="mt-6 font-display text-[clamp(3rem,7vw,6rem)] leading-[0.92] tracking-tight">
                <T k="landing.hero.a" /> <em className="text-leaf not-italic"><T k="landing.hero.b" /></em> <T k="landing.hero.c" />
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="mt-6 max-w-xl text-lg text-muted leading-relaxed"><T k="landing.hero.sub" /></p>
            </Reveal>
            <Reveal delay={240}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className="inline-flex h-12 items-center gap-2 rounded-full bg-forest px-6 text-[15px] font-medium text-cream dark:bg-lime dark:text-forest"><T k="landing.hero.start" /> <ArrowRight className="size-4" /></Link>
                <DemoButton size="lg" variant="secondary"><T k="landing.hero.demo" /></DemoButton>
              </div>
              <p className="mt-4 text-xs text-muted"><T k="landing.hero.note" /></p>
            </Reveal>
          </div>
          <Reveal delay={200}><HeroVisual /></Reveal>
        </div>
      </section>

      {/* PRODUCT TOUR VIDEO */}
      <section id="tour" className="relative overflow-hidden bg-forest py-24 text-cream">
        <div className="grain absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-lime/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5">
          <div className="mx-auto max-w-2xl text-center">
            <Reveal><p className="text-sm font-medium text-lime"><T k="landing.tour.eyebrow" /></p></Reveal>
            <Reveal delay={80}><h2 className="mt-3 font-display text-5xl leading-[1] md:text-6xl"><T k="landing.tour.title" /></h2></Reveal>
            <Reveal delay={140}><p className="mt-5 text-cream/70">From a farm-wide health score to satellite layers, live soil sensors, leaf scans, irrigation and expert review. Recorded from the working app with the seeded demo farm.</p></Reveal>
          </div>
          <Reveal delay={200} className="mt-12"><TourVideo /></Reveal>
          <div className="mt-10 grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
            {[["6", "data sources fused"], ["4", "monitoring zones in the demo farm"], ["10", "crops with agronomic profiles"], ["6", "interface languages"]].map(([n, l]) => (
              <div key={l} className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><p className="font-display text-4xl text-lime">{n}</p><p className="mt-1 text-xs text-cream/60">{l}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* PROBLEM */}
      <section id="about" className="py-24 bg-forest text-cream relative">
        <div className="grain absolute inset-0 opacity-50" />
        <div className="relative mx-auto max-w-7xl px-5">
          <Reveal><p className="text-lime text-sm font-medium"><T k="landing.problem.eyebrow" /></p></Reveal>
          <Reveal delay={80}><h2 className="mt-3 max-w-3xl font-display text-5xl md:text-6xl leading-[1]"><T k="landing.problem.title" /></h2></Reveal>
          <div className="mt-14 grid gap-px overflow-hidden rounded-3xl bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMS.map((p, k) => (
              <Reveal key={p.t} delay={k * 50} className="bg-forest p-6">
                <p.icon className="size-6 text-lime" />
                <p className="mt-4 font-semibold">{p.t}</p>
                <p className="mt-1.5 text-sm text-cream/65">{p.d}</p>
              </Reveal>
            ))}
            <div className="bg-lime text-forest p-6 flex flex-col justify-between">
              <p className="font-display text-3xl leading-tight">Traditional: Detect → Damage → Treat</p>
              <p className="text-sm font-medium mt-4">AgriSentinel: Monitor → Predict → Verify → Intervene → Recover</p>
            </div>
          </div>
        </div>
      </section>

      {/* SOLUTION */}
      <section id="platform" className="py-24">
        <div className="mx-auto max-w-7xl px-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <Reveal><p className="text-leaf text-sm font-medium"><T k="landing.platform.eyebrow" /></p></Reveal>
              <Reveal delay={80}><h2 className="mt-3 max-w-2xl font-display text-5xl md:text-6xl leading-[1]"><T k="landing.platform.title" /></h2></Reveal>
            </div>
            <Reveal delay={120}><p className="max-w-md text-muted">Not just a leaf-photo classifier. AgriSentinel fuses independent data sources to find <b className="text-fg">which zone</b> needs attention, <b className="text-fg">why</b>, and <b className="text-fg">what to check first</b>.</p></Reveal>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {LAYERS.map((l, k) => (
              <Reveal key={l.t} delay={k * 60} className={l.span ?? ""}>
                <div className="group h-full rounded-3xl border border-line bg-card p-6 transition hover:-translate-y-1 hover:shadow-xl hover:border-leaf/40">
                  <div className="grid size-11 place-items-center rounded-2xl bg-soft text-forest dark:text-lime transition group-hover:bg-lime group-hover:text-forest"><l.icon className="size-5" /></div>
                  <p className="mt-5 text-lg font-semibold">{l.t}</p>
                  <p className="mt-1.5 text-sm text-muted">{l.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-24 bg-soft">
        <div className="mx-auto max-w-7xl px-5">
          <Reveal><p className="text-leaf text-sm font-medium"><T k="landing.how.eyebrow" /></p></Reveal>
          <Reveal delay={80}><h2 className="mt-3 font-display text-5xl md:text-6xl"><T k="landing.how.title" /></h2></Reveal>
          <div className="relative mt-14 grid gap-6 md:grid-cols-5">
            <div className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-leaf/0 via-leaf to-leaf/0 md:block" />
            {STEPS.map((s, k) => (
              <Reveal key={s.t} delay={k * 100}>
                <div className="relative">
                  <div className="relative z-10 grid size-14 place-items-center rounded-2xl bg-forest text-lime shadow-lg"><s.icon className="size-6" /></div>
                  <p className="mt-5 font-mono text-xs text-muted">0{k + 1}</p>
                  <p className="mt-1 text-xl font-semibold"><T k={s.t} /></p>
                  <p className="mt-1.5 text-sm text-muted">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* DASHBOARD PREVIEW */}
      <section id="preview" className="py-24">
        <div className="mx-auto max-w-7xl px-5">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] items-center">
            <div>
              <Reveal><p className="text-leaf text-sm font-medium"><T k="landing.preview.eyebrow" /></p></Reveal>
              <Reveal delay={80}><h2 className="mt-3 font-display text-5xl leading-[1]"><T k="landing.preview.title" /></h2></Reveal>
              <Reveal delay={140}>
                <p className="mt-5 text-muted">Measured readings, AI predictions, estimates and simulated demo data are labelled separately throughout the platform, so decisions are never made on numbers you can&apos;t trust.</p>
                <div className="mt-6 flex flex-wrap gap-2 text-xs">
                  {[["Measured", "bg-leaf/15 text-green-700 dark:text-leaf"], ["AI prediction", "bg-violet-500/15 text-violet-700 dark:text-violet-300"], ["Estimate", "bg-sky-500/15 text-sky-700 dark:text-sky-300"], ["Demo Data", "bg-warn/15 text-amber-700"], ["Expert verified", "bg-leaf/15 text-green-700 dark:text-leaf"]].map(([l, c]) => <span key={l} className={`rounded-full px-3 py-1 font-medium ${c}`}>{l}</span>)}
                </div>
                <DemoButton className="mt-8">Open the live demo <ArrowRight className="size-4" /></DemoButton>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <div className="relative pb-10 lg:pr-10">
                <div className="overflow-hidden rounded-[24px] border border-line bg-card shadow-2xl">
                  <div className="flex items-center gap-1.5 border-b border-line bg-soft px-4 py-2.5">
                    <span className="size-2.5 rounded-full bg-red-400" /><span className="size-2.5 rounded-full bg-amber-400" /><span className="size-2.5 rounded-full bg-green-500" />
                    <span className="ml-3 font-mono text-[11px] text-muted">agrisentinel / dashboard</span>
                  </div>
                  <Image src="/media/overview.jpg" alt="AgriSentinel farm overview dashboard with crop health score, soil moisture, alerts and forecast" width={2160} height={1350} sizes="(min-width: 1024px) 700px, 100vw" className="block h-auto w-full" />
                </div>
                <div className="absolute -bottom-2 -right-1 w-[30%] min-w-[130px] overflow-hidden rounded-[26px] border-[6px] border-night bg-night shadow-2xl">
                  <Image src="/media/mobile-alerts.jpg" alt="Pest and disease alerts on a phone" width={780} height={1688} sizes="220px" className="block h-auto w-full rounded-[20px]" />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* PRODUCT GALLERY */}
      <section id="inside" className="py-24 bg-soft">
        <div className="mx-auto max-w-7xl px-5">
          <div className="max-w-2xl">
            <Reveal><p className="text-leaf text-sm font-medium"><T k="landing.gallery.eyebrow" /></p></Reveal>
            <Reveal delay={80}><h2 className="mt-3 font-display text-5xl leading-[1] md:text-6xl"><T k="landing.gallery.title" /></h2></Reveal>
            <Reveal delay={140}><p className="mt-5 text-muted">Click through the modules. These are unedited screens from the running platform; values come from the simulated demo farm and are labelled that way inside the app.</p></Reveal>
          </div>
          <Reveal delay={160} className="mt-12"><ProductGallery /></Reveal>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-24 bg-night text-cream">
        <div className="mx-auto max-w-7xl px-5">
          <Reveal><p className="text-lime text-sm font-medium"><T k="landing.features.eyebrow" /></p></Reveal>
          <Reveal delay={80}><h2 className="mt-3 max-w-3xl font-display text-5xl md:text-6xl leading-[1]"><T k="landing.features.title" /></h2></Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, k) => (
              <Reveal key={f.t} delay={k * 50}>
                <div className="h-full rounded-3xl border border-white/10 bg-white/[.03] p-6 hover:bg-white/[.06] transition">
                  <f.icon className="size-6 text-lime" />
                  <p className="mt-4 font-semibold">{f.t}</p>
                  <p className="mt-1.5 text-sm text-cream/60">{f.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* MOBILE / FIELD */}
      <section id="field" className="py-24 overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 lg:grid-cols-2">
          <div>
            <Reveal><p className="text-leaf text-sm font-medium"><T k="landing.mobile.eyebrow" /></p></Reveal>
            <Reveal delay={80}><h2 className="mt-3 font-display text-5xl leading-[1] md:text-6xl"><T k="landing.mobile.title" /></h2></Reveal>
            <Reveal delay={140}>
              <ul className="mt-8 space-y-4">
                {[
                  [WifiOff, "Works with weak signal", "Last synced data stays readable offline; scans are queued and uploaded when the network returns."],
                  [ScanLine, "Scan in the field", "Use the phone camera directly. Image quality is checked before upload so a blurry photo never becomes a confident answer."],
                  [Bot, "Voice in, voice out", "Ask questions by voice and have answers read aloud, in the farmer's own language."],
                  [Smartphone, "Install like an app", "Add to the home screen as a lightweight PWA, with a low-bandwidth mode for 2G/3G areas."],
                ].map(([Icon, t, d]) => {
                  const I = Icon as typeof WifiOff;
                  return <li key={t as string} className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lime/20 text-leaf"><I className="size-5" /></span><div><p className="font-semibold">{t as string}</p><p className="mt-0.5 text-sm text-muted">{d as string}</p></div></li>;
                })}
              </ul>
            </Reveal>
          </div>
          <Reveal delay={120}>
            <div className="relative mx-auto flex max-w-lg justify-center gap-5">
              <div className="pointer-events-none absolute inset-x-0 top-1/4 mx-auto h-72 w-72 rounded-full bg-lime/25 blur-3xl" />
              {[["mobile-overview", "Farm overview on a phone", "translate-y-8"], ["mobile-alerts", "Alerts on a phone", "-translate-y-4"]].map(([src, alt, tr]) => (
                <div key={src} className={`relative w-1/2 overflow-hidden rounded-[34px] border-[7px] border-night bg-night shadow-2xl ${tr}`}>
                  <div className="absolute left-1/2 top-2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-night" />
                  <Image src={`/media/${src}.jpg`} alt={alt} width={780} height={1688} sizes="260px" className="block h-auto w-full rounded-[27px]" />
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* TECHNOLOGY */}
      <section id="technology" className="py-24">
        <div className="mx-auto max-w-7xl px-5 grid gap-12 lg:grid-cols-2">
          <div>
            <Reveal><p className="text-leaf text-sm font-medium"><T k="landing.tech.eyebrow" /></p></Reveal>
            <Reveal delay={80}><h2 className="mt-3 font-display text-5xl leading-[1]"><T k="landing.tech.title" /></h2></Reveal>
            <Reveal delay={140}>
              <p className="mt-5 text-muted">The hackathon MVP uses a transparent rule-based fusion engine behind a model interface. When a validated machine learning model is trained on local field data, it plugs in without changing the app.</p>
              <ul className="mt-6 space-y-3 text-sm">
                {["Rule-based multi-source fusion with weighted, named factors", "Crop-specific thresholds for 10 crops (configurable)", "Leaf analysis with image-quality gating and an uncertain state", "Interface for MobileNetV3 / EfficientNet models via a Python service", "Outbreak risk estimates, never presented as certainties"].map((t) => <li key={t} className="flex gap-3"><ShieldCheck className="size-5 text-leaf shrink-0" />{t}</li>)}
              </ul>
            </Reveal>
          </div>
          <Reveal delay={100}>
            <div className="rounded-[32px] bg-soft p-6 font-mono text-[12.5px] leading-relaxed">
              <p className="text-muted">{"// Zone D · Chilli · Flowering"}</p>
              <p><span className="text-leaf">assessment</span> = fusion.assess({"{"}</p>
              <p className="pl-4">soilMoisture: <b>17%</b> <span className="text-muted">{"// measured, band 28–42%"}</span></p>
              <p className="pl-4">ndmi: <b>0.06</b> <span className="text-muted">{"// satellite"}</span></p>
              <p className="pl-4">airTemp: <b>31°C</b>, humidity: <b>52%</b></p>
              <p className="pl-4">rain24h: <b>0 mm</b> <span className="text-muted">{"// forecast"}</span></p>
              <p>{"}"})</p>
              <div className="mt-4 rounded-2xl bg-card p-4 font-sans text-sm space-y-2">
                <div className="flex justify-between"><b>Possible water stress</b><span className="text-crit">critical · 34/100</span></div>
                <div className="flex justify-between text-xs"><span>Soil moisture below band</span><span className="text-orange">+0.65</span></div>
                <div className="flex justify-between text-xs"><span>Low canopy moisture index</span><span className="text-orange">+0.27</span></div>
                <div className="flex justify-between text-xs text-muted"><span>Missing: recent leaf scan</span><span>confidence medium</span></div>
                <p className="text-xs pt-2 border-t border-line">→ Verify root-zone moisture by hand, then irrigate Zone D only.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* LANGUAGES */}
      <section id="languages" className="relative py-24 bg-forest text-cream">
        <div className="grain absolute inset-0 opacity-50" />
        <div className="relative mx-auto max-w-7xl px-5">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:items-center">
            <div>
              <Reveal><p className="text-lime text-sm font-medium"><T k="landing.lang.eyebrow" /></p></Reveal>
              <Reveal delay={80}><h2 className="mt-3 font-display text-5xl leading-[1] md:text-6xl"><T k="landing.lang.title" /></h2></Reveal>
              <Reveal delay={140}><p className="mt-5 text-cream/70">English, Kannada, Tamil, Hindi, Telugu and Malayalam across navigation, alerts and forms. Tap a card to switch the whole site. Translations should be reviewed with local extension staff before field use.</p></Reveal>
            </div>
            <Reveal delay={160}><LanguageShowcase /></Reveal>
          </div>
        </div>
      </section>

      {/* CROPS */}
      <section className="py-16 border-y border-line">
        <div className="mx-auto max-w-7xl px-5">
          <p className="text-center text-sm text-muted">Initial crop coverage</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {CROP_NAMES.map((c) => <span key={c} className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm"><Leaf className="size-4 text-leaf" />{c}</span>)}
          </div>
        </div>
      </section>

      {/* BENEFITS / SUSTAINABILITY / USE CASES */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-5">
          <div className="grid gap-4 lg:grid-cols-3">
            <Reveal className="lg:col-span-2">
              <div className="h-full rounded-[32px] bg-gradient-to-br from-forest to-forest-2 p-8 text-cream">
                <p className="text-lime text-sm font-medium">Sustainability impact</p>
                <p className="mt-3 font-display text-4xl md:text-5xl leading-tight">Less water. Fewer chemicals. Treatment only where it&apos;s needed.</p>
                <div className="mt-8 grid gap-4 sm:grid-cols-3 text-sm">
                  {[["Zone-targeted irrigation", "Water applied only to zones below crop thresholds, deferred when rain is forecast."], ["Spot treatment first", "Verification and IPM before any chemical, with treated-area tracking."], ["Transparent estimates", "Water and input savings are computed from your logs with stated assumptions."]].map(([t, d]) => <div key={t} className="rounded-2xl bg-white/[.06] p-4"><p className="font-semibold">{t}</p><p className="mt-1 text-cream/65">{d}</p></div>)}
                </div>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div className="h-full rounded-[32px] border border-line bg-card p-8">
                <p className="text-leaf text-sm font-medium">Smart farming benefits</p>
                <ul className="mt-4 space-y-3 text-sm">
                  {["Earlier, zone-level warnings", "Fewer blanket sprays", "Irrigation matched to need", "Records for every intervention", "Expert help when the AI is unsure", "Works offline and on low-end phones"].map((b) => <li key={b} className="flex gap-2"><Sprout className="size-4 text-leaf mt-0.5 shrink-0" />{b}</li>)}
                </ul>
              </div>
            </Reveal>
          </div>
          <div className="mt-16">
            <Reveal><h3 className="font-display text-4xl">Who it&apos;s for</h3></Reveal>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                { icon: Smartphone, t: "Smallholder farmer", d: "Checks a phone each morning: which zone to walk first, whether to irrigate, and scans a suspicious leaf, even offline." },
                { icon: Stethoscope, t: "Agricultural expert", d: "Reviews AI findings from many farms, corrects diagnoses and sends low-input guidance remotely." },
                { icon: Users, t: "Farm manager / FPO", d: "Oversees multiple farms, tracks interventions and reports water and chemical use for compliance." },
              ].map((u, k) => (
                <Reveal key={u.t} delay={k * 80}>
                  <div className="h-full rounded-3xl border border-line bg-card p-6"><u.icon className="size-6 text-leaf" /><p className="mt-4 font-semibold text-lg">{u.t}</p><p className="mt-1.5 text-sm text-muted">{u.d}</p></div>
                </Reveal>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">Illustrative use cases, not customer testimonials.</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 bg-soft">
        <div className="mx-auto max-w-4xl px-5">
          <Reveal><h2 className="font-display text-5xl text-center"><T k="landing.faq.title" /></h2></Reveal>
          <div className="mt-10 space-y-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-2xl border border-line bg-card p-5 open:shadow-md">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">{q}<span className="text-leaf transition group-open:rotate-45 text-xl">+</span></summary>
                <p className="mt-3 text-sm text-muted leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="py-24">
        <div className="mx-auto max-w-7xl px-5 grid gap-12 lg:grid-cols-2">
          <div>
            <Reveal><p className="text-leaf text-sm font-medium"><T k="landing.contact.eyebrow" /></p></Reveal>
            <Reveal delay={80}><h2 className="mt-3 font-display text-5xl leading-[1]"><T k="landing.contact.title" /></h2></Reveal>
            <Reveal delay={140}>
              <p className="mt-5 text-muted max-w-md">Extension programmes, FPOs, researchers and agri-startups: tell us about your crops and region.</p>
              <div className="mt-8 flex flex-wrap gap-2">
                <DemoButton role="farmer" variant="secondary" size="sm">Farmer demo login</DemoButton>
                <DemoButton role="expert" variant="secondary" size="sm">Expert demo login</DemoButton>
                <DemoButton role="admin" variant="secondary" size="sm">Admin demo login</DemoButton>
              </div>
            </Reveal>
          </div>
          <Reveal delay={100}><div className="rounded-[32px] border border-line bg-card p-6 md:p-8"><ContactForm /></div></Reveal>
        </div>
      </section>

      <footer className="border-t border-line py-12">
        <div className="mx-auto max-w-7xl px-5 grid gap-8 md:grid-cols-4 text-sm">
          <div className="md:col-span-2 space-y-3">
            <Logo />
            <p className="text-muted max-w-sm">Detect Early. Protect Better. Grow Smarter. An AI-powered precision agriculture and crop health intelligence platform, built for Problem Statement 6.</p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold">Platform</p>
            <Link href="/#platform" className="block text-muted hover:text-fg">Overview</Link>
            <Link href="/#features" className="block text-muted hover:text-fg">Features</Link>
            <Link href="/docs" className="block text-muted hover:text-fg">API documentation</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold">Legal</p>
            <Link href="/privacy" className="block text-muted hover:text-fg">Privacy policy</Link>
            <Link href="/terms" className="block text-muted hover:text-fg">Terms of use</Link>
          </div>
        </div>
        <p className="mx-auto max-w-7xl px-5 mt-10 text-xs text-muted">Hackathon prototype. Assessments are decision aids, not agronomic diagnoses. Satellite imagery: Copernicus Sentinel-2. Weather: Open-Meteo. Basemap: Esri, OpenStreetMap contributors.</p>
      </footer>
    </div>
  );
}
