"use client";
import { Languages } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { isLocale, LOCALES, translate, type Key, type Locale } from "@/lib/i18n";

interface Ctx {
  lang: Locale;
  setLang: (l: Locale) => void;
  t: (k: Key) => string;
}
const I18nCtx = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => translate("en", k) });

const STORAGE = "as-lang";
const listeners = new Set<(l: Locale) => void>();

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Locale>("en");
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE);
    if (isLocale(saved)) setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Locale) => {
    localStorage.setItem(STORAGE, l);
    setLangState(l);
    listeners.forEach((f) => f(l));
  }, []);
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (k) => translate(lang, k) }), [lang, setLang]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export const useT = () => useContext(I18nCtx);

/** Subscribe to user-initiated language changes (e.g. to persist them to the profile). */
export function onLanguageChange(f: (l: Locale) => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

/** Inline translated text, usable from server components. */
export function T({ k }: { k: Key }) {
  return <>{useT().t(k)}</>;
}

export function LanguageSwitcher({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { lang, setLang, t } = useT();
  return (
    <label className={twMerge("relative inline-flex items-center", className)} title={t("common.language")}>
      <Languages className="pointer-events-none absolute left-2.5 size-4 text-muted" />
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as Locale)}
        aria-label={t("common.language")}
        className="h-9 appearance-none rounded-full border border-line bg-card pl-8 pr-3 text-sm outline-none focus:border-leaf cursor-pointer"
      >
        {LOCALES.map((l) => <option key={l.code} value={l.code}>{compact ? l.short : l.label}</option>)}
      </select>
    </label>
  );
}
