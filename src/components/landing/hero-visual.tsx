"use client";
import { Droplets, Leaf, Satellite, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";

const ZONES = [
  { c: "#22c55e", l: "A · Tomato", s: "84" },
  { c: "#eab308", l: "B · Rice", s: "63" },
  { c: "#22c55e", l: "C · Maize", s: "78" },
  { c: "#ef4444", l: "D · Chilli", s: "34" },
];

/** Original, asset-free hero illustration: a perspective field with a live zone overlay and scan beam. */
export function HeroVisual() {
  return (
    <div className="relative aspect-[4/3.4] w-full max-w-[640px] mx-auto">
      {/* field */}
      <div className="absolute inset-0 rounded-[36px] overflow-hidden bg-gradient-to-b from-[#1f4d34] via-[#173d29] to-[#0e2418] shadow-[0_40px_120px_-30px_rgba(20,61,41,.8)] ring-1 ring-white/10">
        <div className="absolute inset-x-0 bottom-0 h-[78%] [perspective:700px]">
          <div className="absolute inset-[-30%_-40%_-10%] origin-bottom [transform:rotateX(62deg)]" style={{ background: "repeating-linear-gradient(90deg, rgba(163,230,53,.22) 0 3px, transparent 3px 26px), linear-gradient(180deg, #2f6b3f, #1b4a2c)" }}>
            <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-1.5 p-[18%]">
              {ZONES.map((z, k) => (
                <motion.div key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + k * 0.15 }} className="rounded-md" style={{ background: z.c + "55", boxShadow: `inset 0 0 0 2px ${z.c}` }} />
              ))}
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-[#0b1c13] to-transparent" />
        <div className="absolute left-0 right-0 top-[22%] h-[78%] overflow-hidden">
          <div className="absolute inset-x-0 h-1/3 animate-scan bg-gradient-to-b from-transparent via-lime/25 to-transparent border-b-2 border-lime/70" />
        </div>
        <div className="grain absolute inset-0 opacity-60" />
        <div className="absolute left-6 top-6 flex items-center gap-2 text-[11px] text-cream/80 font-mono">
          <span className="relative flex size-2"><span className="absolute inset-0 rounded-full bg-lime animate-pulse-ring" /><span className="relative size-2 rounded-full bg-lime" /></span>
          LIVE · SENTINEL-2 · 10 m · DEMO DATA
        </div>
      </div>

      {/* floating cards */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="absolute -left-4 sm:-left-10 top-[18%] w-52 glass rounded-2xl p-3.5 shadow-xl animate-float">
        <div className="flex items-center gap-2 text-xs text-muted"><Satellite className="size-3.5 text-leaf" />Vegetation index</div>
        <div className="mt-1 flex items-end gap-1"><span className="text-2xl font-semibold">0.72</span><span className="text-xs text-muted mb-1">NDVI · Zone A</span></div>
        <svg viewBox="0 0 120 28" className="mt-1 w-full"><polyline fill="none" stroke="#22c55e" strokeWidth="2" points="0,22 15,20 30,21 45,16 60,14 75,12 90,9 105,8 120,6" /></svg>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="absolute -right-3 sm:-right-8 top-[8%] w-56 glass rounded-2xl p-3.5 shadow-xl [animation-delay:1.5s] animate-float">
        <div className="flex items-center gap-2 text-xs"><TriangleAlert className="size-3.5 text-crit" /><b>Zone D: possible water stress</b></div>
        <p className="text-[11px] text-muted mt-1">Soil 17% (target 28–42%) · NDMI 0.06</p>
        <div className="mt-2 rounded-lg bg-crit/10 px-2 py-1 text-[11px] text-red-700 dark:text-red-300">Verify moisture, then irrigate Zone D only</div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className="absolute -bottom-6 left-[12%] w-60 glass rounded-2xl p-3.5 shadow-xl [animation-delay:3s] animate-float">
        <div className="flex items-center justify-between text-xs"><span className="flex items-center gap-1.5 text-muted"><Droplets className="size-3.5 text-sky-500" />Soil sensors</span><span className="text-leaf">● 4 online</span></div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {ZONES.map((z) => <div key={z.l} className="rounded-lg bg-soft p-1.5 text-center"><div className="text-[10px] text-muted">{z.l.split(" ")[0]}</div><div className="text-sm font-semibold" style={{ color: z.c }}>{z.s}</div></div>)}
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.5 }} className="absolute right-[8%] bottom-[14%] glass rounded-full pl-2 pr-3 py-1.5 shadow-xl flex items-center gap-2 text-xs">
        <span className="grid size-6 place-items-center rounded-full bg-lime text-forest"><Leaf className="size-3.5" /></span>Farm health <b>82/100</b>
      </motion.div>
    </div>
  );
}
