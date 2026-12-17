"use client";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "../logo";
import { LanguageSwitcher, useT } from "../i18n";
import { ThemeToggle } from "../theme-toggle";
import type { Key } from "@/lib/i18n";
import { cx } from "../ui";
import { DemoButton } from "./demo-button";

const LINKS: [Key, string][] = [
  ["landing.nav.home", "/#top"],
  ["landing.nav.platform", "/#platform"],
  ["landing.nav.features", "/#features"],
  ["landing.nav.how", "/#how"],
  ["landing.nav.technology", "/#technology"],
  ["landing.nav.about", "/#about"],
  ["landing.nav.contact", "/#contact"],
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { t, lang } = useT();
  // Indic labels run longer: keep the inline nav for very wide screens only.
  const wide = lang === "en";
  useEffect(() => {
    const f = () => setScrolled(scrollY > 20);
    f();
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  return (
    <header className={cx("fixed inset-x-0 top-0 z-50 transition-all", scrolled ? "py-2" : "py-4")}>
      <div className={cx("mx-auto flex max-w-7xl items-center gap-6 rounded-full px-4 sm:px-5 h-14 transition-all", scrolled ? "glass shadow-lg mx-3 sm:mx-auto" : "")}>
        <Logo />
        <nav className={cx("hidden items-center gap-1 text-sm", wide ? "xl:flex" : "2xl:flex")}>
          {LINKS.map(([l, h]) => <Link key={l} href={h} className="whitespace-nowrap rounded-full px-3 py-1.5 text-muted hover:text-fg hover:bg-soft transition">{t(l)}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <LanguageSwitcher compact className="sm:hidden" />
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <ThemeToggle />
          <Link href="/login" className="hidden sm:inline-flex rounded-full px-3 h-9 items-center whitespace-nowrap text-sm hover:bg-soft">{t("common.login")}</Link>
          <DemoButton className="hidden md:inline-flex whitespace-nowrap" variant="secondary" size="sm">{t("common.liveDemo")}</DemoButton>
          <Link href="/register" className="inline-flex rounded-full bg-forest text-cream dark:bg-lime dark:text-forest px-4 h-9 items-center text-sm font-medium whitespace-nowrap">{t("common.getStarted")}</Link>
          <button className={cx("grid size-9 place-items-center", wide ? "xl:hidden" : "2xl:hidden")} onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X className="size-5" /> : <Menu className="size-5" />}</button>
        </div>
      </div>
      {open && (
        <div className="mx-3 mt-2 glass rounded-3xl p-3 shadow-xl">
          {LINKS.map(([l, h]) => <Link key={l} href={h} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-soft">{t(l)}</Link>)}
          <Link href="/login" className="block rounded-xl px-3 py-2.5 hover:bg-soft">{t("common.login")}</Link>
          <DemoButton className="w-full mt-2">{t("common.liveDemo")}</DemoButton>
        </div>
      )}
    </header>
  );
}
