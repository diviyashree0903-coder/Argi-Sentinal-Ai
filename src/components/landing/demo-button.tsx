import Link from "next/link";
import type { ReactNode } from "react";
import { clsx as cx } from "clsx";

/** Sends visitors to the sign-in page with a demo account pre-selected. No automatic login. */
export function DemoButton({ role = "farmer", children, className, variant = "lime", size = "md" }: { role?: "farmer" | "expert" | "manager" | "admin"; children: ReactNode; className?: string; variant?: "lime" | "secondary" | "primary" | "ghost"; size?: "sm" | "md" | "lg" }) {
  const v = {
    lime: "bg-lime text-forest hover:brightness-95",
    primary: "bg-forest text-cream dark:bg-lime dark:text-forest",
    secondary: "border border-line bg-card hover:bg-soft",
    ghost: "hover:bg-soft",
  }[variant];
  const s = { sm: "h-9 px-3.5 text-sm", md: "h-11 px-5 text-sm", lg: "h-12 px-6 text-[15px]" }[size];
  return (
    <Link href={`/login?demo=${role}`} className={cx("inline-flex items-center justify-center gap-2 rounded-full font-medium transition", v, s, className)}>
      {children}
    </Link>
  );
}
