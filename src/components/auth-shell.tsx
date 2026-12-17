import { Leaf, Satellite, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between"><Logo /><ThemeToggle /></div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <h1 className="font-display text-5xl tracking-tight">{title}</h1>
            {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-forest text-cream lg:flex flex-col justify-end p-12">
        <div className="absolute inset-0 opacity-60" style={{ background: "repeating-linear-gradient(100deg, rgba(163,230,53,.12) 0 2px, transparent 2px 28px)" }} />
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-lime/15 blur-3xl" />
        <div className="grain absolute inset-0 opacity-60" />
        <div className="relative space-y-6">
          <p className="font-display text-5xl leading-[1.02]">Monitor. Predict risk. Verify. Intervene. Recover.</p>
          <div className="space-y-3 text-sm text-cream/75">
            <p className="flex gap-3"><Satellite className="size-5 text-lime" />Satellite, soil, weather and leaf scans fused per zone</p>
            <p className="flex gap-3"><ShieldCheck className="size-5 text-lime" />Explainable alerts with expert verification</p>
            <p className="flex gap-3"><Leaf className="size-5 text-lime" />Targeted, low-input recommendations</p>
          </div>
        </div>
      </div>
    </div>
  );
}
