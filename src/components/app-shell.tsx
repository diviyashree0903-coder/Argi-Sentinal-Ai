"use client";
import {
  Bell, Bot, BrainCircuit, CloudSun, Droplets, FileBarChart, FlaskConical, Gauge, HeartPulse, LayoutDashboard, LogOut, Map, Menu, PanelLeftClose, PanelLeftOpen,
  Radio, ScanLine, Settings, ShieldAlert, Sparkles, Stethoscope, Tractor, Users, Wifi, WifiOff, X, Wand2, UserCheck,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, useApi } from "@/lib/client";
import type { Farm, Role, Zone } from "@/lib/types";
import type { Key } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n";
import { LanguageSwitcher, onLanguageChange, useT } from "./i18n";
import { LogoMark } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Badge, cx, Skeleton } from "./ui";

type PublicUser = { id: string; name: string; email: string; role: Role; demo: boolean; language: string; onboarded: boolean; emailVerified: boolean; preferences: Record<string, boolean>; mobile?: string; state?: string; district?: string };
export type FarmWithZones = Farm & { zones: Omit<Zone, "satellite">[] };

interface Ctx {
  user: PublicUser | null;
  unread: number;
  farms: FarmWithZones[];
  farm: FarmWithZones | null;
  setFarmId: (id: string) => void;
  reloadFarms: () => void;
  reloadMe: () => void;
  online: boolean;
}
const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

const NAV: { group: Key; items: { href: string; label: Key; icon: typeof Gauge; roles?: Role[]; demo?: boolean }[] }[] = [
  {
    group: "nav.monitor" as Key,
    items: [
      { href: "/dashboard", label: "nav.overview" as Key, icon: LayoutDashboard },
      { href: "/dashboard/farms", label: "nav.farms" as Key, icon: Tractor },
      { href: "/dashboard/health", label: "nav.health" as Key, icon: HeartPulse },
      { href: "/dashboard/scanner", label: "nav.scanner" as Key, icon: ScanLine },
      { href: "/dashboard/satellite", label: "nav.satellite" as Key, icon: Map },
      { href: "/dashboard/sensors", label: "nav.sensors" as Key, icon: Radio },
      { href: "/dashboard/weather", label: "nav.weather" as Key, icon: CloudSun },
      { href: "/dashboard/alerts", label: "nav.alerts" as Key, icon: ShieldAlert },
    ],
  },
  {
    group: "nav.act" as Key,
    items: [
      { href: "/dashboard/recommendations", label: "nav.recommendations" as Key, icon: Sparkles },
      { href: "/dashboard/irrigation", label: "nav.irrigation" as Key, icon: Droplets },
      { href: "/dashboard/nutrients", label: "nav.nutrients" as Key, icon: FlaskConical },
      { href: "/dashboard/assistant", label: "nav.assistant" as Key, icon: Bot },
      { href: "/dashboard/reports", label: "nav.reports" as Key, icon: FileBarChart },
      { href: "/dashboard/consult", label: "nav.consult" as Key, icon: Stethoscope },
    ],
  },
  {
    group: "nav.workspace" as Key,
    items: [
      { href: "/dashboard/expert", label: "nav.expert" as Key, icon: UserCheck, roles: ["expert", "admin"] },
      { href: "/dashboard/admin", label: "nav.admin" as Key, icon: Users, roles: ["admin"] },
      { href: "/dashboard/demo", label: "nav.demo" as Key, icon: Wand2, demo: true },
      { href: "/dashboard/notifications", label: "nav.notifications" as Key, icon: Bell },
      { href: "/dashboard/settings", label: "nav.settings" as Key, icon: Settings },
    ],
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const me = useApi<{ user: PublicUser; unread: number }>("/api/v1/auth/me", { poll: 30000 });
  const farmsQ = useApi<{ farms: FarmWithZones[] }>("/api/v1/farms");
  const [farmId, setFarmIdState] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const { t, setLang } = useT();

  useEffect(() => {
    setFarmIdState(localStorage.getItem("as-farm"));
    setCollapsed(localStorage.getItem("as-collapsed") === "1");
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener("online", on);
    addEventListener("offline", off);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => setMobileOpen(false), [path]);

  const farms = farmsQ.data?.farms ?? [];
  const farm = farms.find((f) => f.id === farmId) ?? farms[0] ?? null;
  const user = me.data?.user ?? null;

  useEffect(() => {
    if (user && !user.onboarded && user.role === "farmer" && farmsQ.data && farms.length === 0) router.replace("/onboarding");
  }, [user, farmsQ.data, farms.length, router]);

  // Adopt the profile language on first visit; persist switcher changes to the profile.
  useEffect(() => {
    if (user && !localStorage.getItem("as-lang") && isLocale(user.language)) setLang(user.language);
  }, [user, setLang]);
  useEffect(() => onLanguageChange((l) => { api("/api/v1/auth/me", { method: "PATCH", body: { language: l } }).catch(() => {}); }), []);

  const setFarmId = useCallback((id: string) => {
    localStorage.setItem("as-farm", id);
    setFarmIdState(id);
  }, []);

  const ctx = useMemo<Ctx>(() => ({ user, unread: me.data?.unread ?? 0, farms, farm, setFarmId, reloadFarms: () => farmsQ.reload(true), reloadMe: () => me.reload(true), online }), [user, me, farms, farm, setFarmId, farmsQ, online]);

  const logout = async () => {
    await api("/api/v1/auth/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem("as-farm");
    router.push("/login");
  };

  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((i) => (!i.roles || (user && i.roles.includes(user.role))) && (!i.demo || user?.demo)) }));

  const sidebar = (
    <nav className="flex h-full flex-col">
      <div className={cx("flex items-center h-16 px-4 gap-2.5", collapsed && "lg:justify-center lg:px-0")}>
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-cream">
          <LogoMark />
          <span className={cx(collapsed && "lg:hidden")}>AgriSentinel<span className="text-lime"> AI</span></span>
        </Link>
        <button className="ml-auto lg:hidden text-cream/70" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-5 [scrollbar-width:thin]">
        {nav.map((g) => (
          <div key={g.group}>
            <div className={cx("px-3 pb-1.5 text-[10px] uppercase tracking-[.16em] text-cream/40", collapsed && "lg:hidden")}>{t(g.group)}</div>
            <ul className="space-y-0.5">
              {g.items.map((i) => {
                const active = i.href === "/dashboard" ? path === i.href : path.startsWith(i.href);
                return (
                  <li key={i.href}>
                    <Link href={i.href} title={t(i.label)} className={cx("group flex items-center gap-3 rounded-xl px-3 h-9 text-[13.5px] transition", active ? "bg-lime text-forest font-medium" : "text-cream/75 hover:bg-white/7 hover:text-cream", collapsed && "lg:justify-center lg:px-0")}>
                      <i.icon className="size-[17px] shrink-0" />
                      <span className={cx("truncate", collapsed && "lg:hidden")}>{t(i.label)}</span>
                      {i.href === "/dashboard/notifications" && ctx.unread > 0 && <span className={cx("ml-auto rounded-full bg-crit px-1.5 text-[10px] text-white", collapsed && "lg:hidden")}>{ctx.unread}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className={cx("border-t border-white/10 p-3", collapsed && "lg:hidden")}>
        <div className="flex items-center gap-3 rounded-xl p-2">
          <div className="grid size-9 place-items-center rounded-full bg-lime/20 text-lime text-sm font-semibold">{user?.name?.[0] ?? "?"}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm text-cream">{user?.name ?? "…"}</div>
            <div className="text-[11px] text-cream/50 capitalize">{user?.role}{user?.demo ? " · demo" : ""}</div>
          </div>
          <button onClick={logout} className="text-cream/60 hover:text-cream" aria-label={t("common.logout")} title={t("common.logout")}><LogOut className="size-4" /></button>
        </div>
      </div>
    </nav>
  );

  return (
    <AppCtx.Provider value={ctx}>
      <div className="flex min-h-screen">
        <aside className={cx("hidden lg:block fixed inset-y-0 left-0 z-30 bg-forest dark:bg-night-2 dark:border-r dark:border-line transition-[width] duration-300", collapsed ? "w-[72px]" : "w-64")}>{sidebar}</aside>
        {mobileOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMobileOpen(false)} />}
        <aside className={cx("fixed inset-y-0 left-0 z-50 w-72 bg-forest transition-transform lg:hidden", mobileOpen ? "translate-x-0" : "-translate-x-full")}>{sidebar}</aside>

        <div className={cx("flex-1 min-w-0 transition-[padding] duration-300", collapsed ? "lg:pl-[72px]" : "lg:pl-64")}>
          {user?.demo && (
            <div className="bg-warn/15 text-amber-800 dark:text-warn text-xs px-4 py-1.5 text-center border-b border-warn/20">
              {t("common.demoBanner")}
            </div>
          )}
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur md:px-6">
            <button className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
            <button className="hidden lg:grid size-9 place-items-center rounded-full hover:bg-soft" onClick={() => { setCollapsed(!collapsed); localStorage.setItem("as-collapsed", collapsed ? "0" : "1"); }} aria-label="Toggle sidebar">
              {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
            {farmsQ.loading ? <Skeleton className="h-9 w-48" /> : farms.length > 0 ? (
              <select value={farm?.id} onChange={(e) => setFarmId(e.target.value)} className="h-9 max-w-[50vw] rounded-full border border-line bg-card px-3 text-sm font-medium outline-none focus:border-leaf" aria-label="Select farm">
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name} · {f.sizeAcres} ac</option>)}
              </select>
            ) : <Link href="/onboarding" className="text-sm text-leaf font-medium">{t("common.addFirstFarm")}</Link>}
            <div className="ml-auto flex items-center gap-1.5">
              <span className={cx("hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium", online ? "bg-leaf/10 text-green-700 dark:text-leaf" : "bg-warn/15 text-amber-700")} title={online ? "Connected" : "Offline: showing cached data"}>
                {online ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}{online ? t("common.online") : t("common.offline")}
              </span>
              <Link href="/dashboard/assistant" className="hidden md:grid size-9 place-items-center rounded-full hover:bg-soft" title="AI assistant"><BrainCircuit className="size-4" /></Link>
              <Link href="/dashboard/notifications" className="relative grid size-9 place-items-center rounded-full hover:bg-soft" aria-label="Notifications">
                <Bell className="size-4" />
                {ctx.unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-crit ring-2 ring-bg" />}
              </Link>
              <LanguageSwitcher compact className="sm:hidden" />
              <LanguageSwitcher className="hidden sm:inline-flex" />
              <ThemeToggle />
              {user && <Badge tone="lime" className="hidden md:inline-flex capitalize">{user.role}</Badge>}
            </div>
          </header>
          {!online && <div className="bg-warn/10 text-xs px-6 py-2 border-b border-warn/20">{t("common.offlineBanner")}</div>}
          <main className="px-4 py-6 md:px-8 md:py-8 max-w-[1500px] mx-auto">{children}</main>
        </div>
      </div>
    </AppCtx.Provider>
  );
}

export function NeedFarm({ children }: { children: (farm: FarmWithZones) => ReactNode }) {
  const { farm, farms } = useApp();
  const { t } = useT();
  if (!farm && farms.length === 0)
    return (
      <div className="rounded-3xl border border-dashed border-line p-12 text-center">
        <p className="font-display text-3xl">{t("common.noFarm")}</p>
        <p className="text-muted mt-2">{t("common.noFarmBody")}</p>
        <Link href="/onboarding" className="inline-flex mt-5 rounded-full bg-forest text-cream px-5 h-10 items-center text-sm">{t("common.setupFarm")}</Link>
      </div>
    );
  if (!farm) return <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((k) => <div key={k} className="skeleton h-40" />)}</div>;
  return <>{children(farm)}</>;
}
