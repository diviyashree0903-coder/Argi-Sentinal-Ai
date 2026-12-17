"use client";
import { useT } from "@/components/i18n";
import { Bell, BellRing, CheckCheck, CloudRain, Droplets, Radio, ShieldAlert, Stethoscope, Thermometer, TriangleAlert } from "lucide-react";
import { useApp } from "@/components/app-shell";
import { Badge, Button, Card, cx, Empty, PageHeader, Skeleton } from "@/components/ui";
import { ago, api, useApi } from "@/lib/client";
import type { Notification } from "@/lib/types";

const ICON: Record<string, typeof Bell> = { critical: TriangleAlert, disease: ShieldAlert, pest: ShieldAlert, moisture: Droplets, rain: CloudRain, heat: Thermometer, sensor: Radio, expert: Stethoscope, irrigation: Droplets, system: Bell };

export default function NotificationsPage() {
  const { t } = useT();
  const q = useApi<{ notifications: Notification[] }>("/api/v1/notifications", { poll: 15000 });
  const { reloadMe } = useApp();
  const markAll = async () => { await api("/api/v1/notifications", { method: "PATCH", body: { all: true } }); q.reload(true); reloadMe(); };
  const enablePush = async () => {
    if (!("Notification" in window)) return alert("Notifications are not supported in this browser.");
    const p = await Notification.requestPermission();
    if (p === "granted") new Notification("AgriSentinel AI", { body: "Browser notifications enabled for critical crop alerts.", icon: "/icon.svg" });
  };
  const list = q.data?.notifications ?? [];
  return (
    <>
      <PageHeader title={t("page.notifications.title")} subtitle={t("page.notifications.subtitle")} actions={<><Button variant="secondary" onClick={enablePush}><BellRing className="size-4" />Enable push</Button><Button variant="secondary" onClick={markAll}><CheckCheck className="size-4" />Mark all read</Button></>} />
      <Card>
        {q.loading && !q.data ? <div className="p-4"><Skeleton className="h-48" /></div> : list.length === 0 ? <Empty title="You're all caught up" /> : (
          <ul>
            {list.map((n) => {
              const I = ICON[n.category] ?? Bell;
              return (
                <li key={n.id} className={cx("flex gap-4 border-b border-line p-4 last:border-0", !n.read && "bg-leaf/5")}>
                  <div className={cx("grid size-10 shrink-0 place-items-center rounded-xl", n.category === "critical" ? "bg-crit/10 text-crit" : "bg-soft text-forest dark:text-lime")}><I className="size-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><b className="text-sm">{n.title}</b>{!n.read && <span className="size-2 rounded-full bg-leaf" />}</div>
                    <p className="text-sm text-muted">{n.body}</p>
                  </div>
                  <div className="text-right shrink-0"><Badge>{n.category}</Badge><p className="text-xs text-muted mt-1">{ago(n.createdAt)}</p></div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <p className="text-xs text-muted mt-3">Email, SMS and WhatsApp channels are configurable adapters (see README). In-app and browser notifications work out of the box.</p>
    </>
  );
}
