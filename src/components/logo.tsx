import Link from "next/link";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="12" fill="#143d29" />
      <path d="M20 8c7 4 9.5 12 3 22-1 .2-2 .2-3 .2-6.5-10-4-18 0-22.2Z" fill="#22c55e" />
      <path d="M20 30.2V14" stroke="#a3e635" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="29" cy="11" r="3" fill="#a3e635" />
      <circle cx="29" cy="11" r="6" fill="none" stroke="#a3e635" strokeOpacity=".45" />
    </svg>
  );
}

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-semibold tracking-tight">
      <LogoMark />
      <span className={light ? "text-cream" : ""}>
        AgriSentinel<span className="text-leaf"> AI</span>
      </span>
    </Link>
  );
}
