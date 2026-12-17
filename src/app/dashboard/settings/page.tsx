"use client";
import { useT } from "@/components/i18n";
import { MailCheck, Save } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useApp } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, Field, Input, PageHeader, Select, Toggle } from "@/components/ui";
import { api } from "@/lib/client";
import { LANGUAGES } from "@/lib/knowledge";

export default function SettingsPage() {
  return <Suspense><Settings /></Suspense>;
}

function Settings() {
  const { t } = useT();
  const { user, reloadMe } = useApp();
  const sp = useSearchParams();
  const [f, setF] = useState({ name: "", mobile: "", language: "en", state: "", district: "" });
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<{ text: string; url?: string } | null>(null);
  useEffect(() => {
    if (user) {
      setF({ name: user.name, mobile: user.mobile ?? "", language: user.language, state: user.state ?? "", district: user.district ?? "" });
      setPrefs(user.preferences);
    }
  }, [user]);
  const save = async () => {
    await api("/api/v1/auth/me", { method: "PATCH", body: { ...f, preferences: prefs } });
    localStorage.setItem("as-lowbw", prefs.lowBandwidth ? "1" : "0");
    document.documentElement.classList.toggle("low-bandwidth", !!prefs.lowBandwidth);
    reloadMe();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  const verify = async () => {
    const r = await api<{ message: string; devVerifyUrl?: string }>("/api/v1/auth/verify-email", { method: "POST", body: {} });
    setVerifyMsg({ text: r.message, url: r.devVerifyUrl });
  };
  if (!user) return null;
  const P = (k: string, label: string, desc: string) => <Toggle checked={!!prefs[k]} onChange={(v) => setPrefs({ ...prefs, [k]: v })} label={label} desc={desc} />;
  return (
    <>
      <PageHeader title={t("page.settings.title")} subtitle={t("page.settings.subtitle")} actions={<Button onClick={save}><Save className="size-4" />{saved ? t("common.saved") : t("common.save")}</Button>} />
      {sp.get("verified") === "1" && <p className="mb-4 rounded-xl bg-leaf/10 p-3 text-sm">Email verified. Thank you!</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Profile" />
          <div className="p-5 grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Mobile"><Input value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} /></Field>
            <Field label="State"><Input value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} /></Field>
            <Field label="District"><Input value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} /></Field>
            <Field label="Preferred language"><Select value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</Select></Field>
            <div>
              <p className="text-[13px] font-medium mb-1.5">Email</p>
              <p className="text-sm">{user.email} {user.emailVerified ? <Badge tone="green">verified</Badge> : <Badge tone="amber">unverified</Badge>}</p>
              {!user.emailVerified && !user.demo && <Button size="sm" variant="secondary" className="mt-2" onClick={verify}><MailCheck className="size-3.5" />Send verification link</Button>}
              {verifyMsg && <p className="text-xs text-muted mt-2">{verifyMsg.text}{verifyMsg.url && <> (dev mode, no email provider configured: <a className="text-leaf underline" href={verifyMsg.url}>open link</a>)</>}</p>}
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Monitoring & alerts" />
          <div className="px-5 pb-3 divide-y divide-line">
            {P("diseaseAlerts", "Disease & pest alerts", "Risk warnings and suspected disease stress")}
            {P("weatherAlerts", "Weather alerts", "Heavy rain, heat stress, wind")}
            {P("irrigationReminders", "Irrigation reminders", "Zone-specific irrigation suggestions")}
            {P("nutrientMonitoring", "Nutrient monitoring", "Red-edge and soil pH screening")}
            {P("lowBandwidth", "Low-bandwidth mode", "Smaller images, no animations, fewer refreshes")}
          </div>
        </Card>
        <Card className="p-5 text-sm space-y-1">
          <p className="font-semibold mb-2">Account</p>
          <p className="text-muted">Role: <b className="text-fg capitalize">{user.role}</b>{user.demo && " (demo)"}</p>
          <p className="text-muted">Sessions use HTTP-only cookies with 15-minute access tokens and rotating refresh tokens. Changing your password signs out every device.</p>
        </Card>
      </div>
    </>
  );
}
