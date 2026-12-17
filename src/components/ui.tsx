"use client";
import clsx, { type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { AlertTriangle, Inbox, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useT } from "./i18n";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export const cx = (...c: ClassValue[]) => twMerge(clsx(c));

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "lime" | "danger"; size?: "sm" | "md" | "lg"; loading?: boolean; href?: string };
const btnBase = "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
const btnVariants = {
  primary: "bg-forest text-cream hover:bg-forest-2 dark:bg-lime dark:text-forest dark:hover:bg-lime/90 shadow-sm",
  secondary: "bg-card text-fg border border-line hover:border-forest/40 hover:bg-soft",
  ghost: "text-fg hover:bg-soft",
  lime: "bg-lime text-forest hover:brightness-105 shadow-[0_8px_30px_-8px_rgba(163,230,53,.6)]",
  danger: "bg-crit text-white hover:bg-crit/90",
};
const btnSizes = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-[15px]" };

export function Button({ variant = "primary", size = "md", loading, className, children, href, ...rest }: BtnProps) {
  const cls = cx(btnBase, btnVariants[variant], btnSizes[size], className);
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return (
    <button className={cls} disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-3xl border border-line bg-card", className)} {...rest}>{children}</div>;
}

export function CardHeader({ title, subtitle, action, icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5">
      <div className="flex items-start gap-3 min-w-0">
        {icon && <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-soft text-forest dark:text-lime">{icon}</div>}
        <div className="min-w-0">
          <h3 className="font-semibold tracking-tight">{title}</h3>
          {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

const tones = {
  green: "bg-leaf/12 text-green-700 dark:text-leaf ring-leaf/25",
  lime: "bg-lime/20 text-lime-800 dark:text-lime ring-lime/30",
  amber: "bg-warn/12 text-amber-700 dark:text-warn ring-warn/25",
  orange: "bg-orange/12 text-orange-700 dark:text-orange ring-orange/25",
  red: "bg-crit/10 text-red-700 dark:text-red-400 ring-crit/25",
  grey: "bg-soft text-muted ring-line",
  blue: "bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-sky-500/25",
  violet: "bg-violet-500/10 text-violet-700 dark:text-violet-300 ring-violet-500/25",
};
export type Tone = keyof typeof tones;

export function Badge({ tone = "grey", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap", tones[tone], className)}>{children}</span>;
}

/** Labels that make the provenance of every number explicit. */
export function DataTag({ kind }: { kind: "measured" | "simulated" | "ai" | "estimate" | "demo" | "forecast" | "satellite" | "manual" | "heuristic" | "reviewed" }) {
  const map: Record<string, [Tone, string]> = {
    measured: ["green", "Measured"],
    simulated: ["amber", "Simulated"],
    demo: ["amber", "Demo Data"],
    ai: ["violet", "AI prediction"],
    heuristic: ["violet", "Heuristic model"],
    estimate: ["blue", "Estimate"],
    forecast: ["blue", "Forecast"],
    satellite: ["lime", "Satellite"],
    manual: ["grey", "Manual input"],
    reviewed: ["green", "Expert verified"],
  };
  const [tone, label] = map[kind];
  return <Badge tone={tone}>{kind === "reviewed" && <ShieldCheck className="size-3" />}{label}</Badge>;
}

export const originTag = (o?: string) =>
  o === "measured" ? "measured" : o === "simulated" ? "simulated" : o === "satellite-demo" ? "demo" : o === "satellite" ? "satellite" : o === "forecast" ? "forecast" : o === "ai-scan" ? "ai" : o === "manual" ? "manual" : "estimate";

export const STATUS = {
  healthy: { tone: "green" as Tone, label: "Healthy", color: "#22c55e" },
  watch: { tone: "amber" as Tone, label: "Early warning", color: "#eab308" },
  high: { tone: "orange" as Tone, label: "High stress", color: "#f97316" },
  critical: { tone: "red" as Tone, label: "Critical", color: "#ef4444" },
  insufficient: { tone: "grey" as Tone, label: "Insufficient data", color: "#9ca3af" },
};
export type StatusKey = keyof typeof STATUS;

export function StatusBadge({ status }: { status: StatusKey }) {
  const s = STATUS[status];
  const { t } = useT();
  return (
    <Badge tone={s.tone}>
      <span className="size-1.5 rounded-full" style={{ background: s.color }} />
      {t(`status.${status}`)}
    </Badge>
  );
}

export function PriorityBadge({ p }: { p: "low" | "medium" | "high" | "critical" }) {
  const t: Record<string, Tone> = { low: "grey", medium: "amber", high: "orange", critical: "red" };
  return <Badge tone={t[p]}>{p[0].toUpperCase() + p.slice(1)}</Badge>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("skeleton", className)} />;
}

export function Empty({ title, body, action, icon }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="grid size-12 place-items-center rounded-2xl bg-soft text-muted mb-3">{icon ?? <Inbox className="size-5" />}</div>
      <p className="font-medium">{title}</p>
      {body && <p className="text-sm text-muted mt-1 max-w-sm">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-crit/30 bg-crit/5 p-4 text-sm">
      <AlertTriangle className="size-5 text-crit shrink-0" />
      <p className="flex-1">{message}</p>
      {retry && <Button size="sm" variant="secondary" onClick={retry}><RetryLabel /></Button>}
    </div>
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="block text-[13px] font-medium mb-1.5">{children}</label>;
}

const fieldCls = "w-full rounded-xl border border-line bg-card px-3.5 h-11 text-sm outline-none transition focus:border-leaf focus:ring-4 focus:ring-leaf/15 placeholder:text-muted/70";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(fieldCls, props.className)} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(fieldCls, "pr-8", props.className)} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(fieldCls, "h-auto py-3 min-h-24", props.className)} />;
}

export function Field({ label, error, children, hint }: { label: string; error?: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-crit mt-1">{error}</p> : hint ? <p className="text-xs text-muted mt-1">{hint}</p> : null}
    </div>
  );
}

export function Stat({ label, value, unit, sub, tag, icon, tone }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode; tag?: ReactNode; icon?: ReactNode; tone?: string }) {
  return (
    <Card className="p-5 flex flex-col gap-3 min-h-[140px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] text-muted flex items-center gap-2">{icon}{label}</span>
        {tag}
      </div>
      <div className="flex items-baseline gap-1">
        <span className={cx("text-4xl font-semibold tracking-tight tabular-nums", tone)}>{value}</span>
        {unit && <span className="text-muted text-sm">{unit}</span>}
      </div>
      {sub && <div className="text-xs text-muted mt-auto">{sub}</div>}
    </Card>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
      <div>
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h1 className="font-display text-4xl md:text-5xl tracking-tight leading-none">{title}</h1>
        {subtitle && <p className="text-muted mt-2 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string }) {
  return (
    <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
      <span>
        <span className="text-sm font-medium block">{label}</span>
        {desc && <span className="text-xs text-muted">{desc}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cx("relative h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-leaf" : "bg-line")}>
        <span className={cx("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </label>
  );
}

export function ScoreRing({ score, size = 132, label }: { score: number | null; size?: number; label?: string }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const v = score ?? 0;
  const color = score == null ? "#9ca3af" : v >= 75 ? "#22c55e" : v >= 55 ? "#eab308" : v >= 35 ? "#f97316" : "#ef4444";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth="10" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset 1s ease" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-3xl font-semibold tabular-nums">{score ?? "—"}</div>
          <div className="text-[11px] text-muted">{label ?? "/ 100"}</div>
        </div>
      </div>
    </div>
  );
}

function RetryLabel() {
  return <>{useT().t("common.retry")}</>;
}
