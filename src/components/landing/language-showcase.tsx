"use client";
import { Check } from "lucide-react";
import { LOCALES, translate } from "@/lib/i18n";
import { useT } from "../i18n";
import { cx } from "../ui";

/** Shows the hero line in each supported language; clicking switches the whole site. */
export function LanguageShowcase() {
  const { lang, setLang } = useT();
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {LOCALES.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          className={cx("group relative flex flex-col justify-start rounded-3xl border p-5 text-left transition hover:-translate-y-0.5", lang === l.code ? "border-lime bg-white/[.08]" : "border-white/10 bg-white/[.03] hover:bg-white/[.06]")}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-cream/60">{l.label}</span>
            {lang === l.code && <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 text-[11px] font-medium text-forest"><Check className="size-3" />Active</span>}
          </div>
          <p className="mt-3 text-xl font-semibold leading-snug text-cream">
            {translate(l.code, "landing.hero.a")} <span className="text-lime">{translate(l.code, "landing.hero.b")}</span> {translate(l.code, "landing.hero.c")}
          </p>
          <p className="mt-2 text-sm text-cream/55">{translate(l.code, "nav.scanner")} · {translate(l.code, "nav.irrigation")} · {translate(l.code, "nav.alerts")}</p>
        </button>
      ))}
    </div>
  );
}
