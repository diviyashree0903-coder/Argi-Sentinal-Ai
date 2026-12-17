"use client";
import { useT } from "@/components/i18n";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input, Select } from "@/components/ui";
import { api, type ApiError } from "@/lib/client";
import { LANGUAGES } from "@/lib/knowledge";

const STATES = ["Andhra Pradesh", "Karnataka", "Kerala", "Maharashtra", "Punjab", "Tamil Nadu", "Telangana", "Uttar Pradesh", "West Bengal", "Other"];

export default function RegisterPage() {
  const router = useRouter();
  const { t, lang } = useT();
  const [f, setF] = useState({ name: "", email: "", mobile: "", password: "", confirmPassword: "", language: lang as string, state: "Tamil Nadu", district: "", role: "farmer", consent: false });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean) => setF({ ...f, [k]: v });

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email";
    if (f.mobile && !/^\+?[0-9]{10,14}$/.test(f.mobile)) e.mobile = "10–14 digits";
    if (f.password.length < 8 || !/[A-Z]/.test(f.password) || !/[0-9]/.test(f.password)) e.password = "At least 8 characters, with an uppercase letter and a number";
    if (f.password !== f.confirmPassword) e.confirmPassword = "Passwords do not match";
    if (!f.consent) e.consent = "Please accept the terms and privacy policy";
    setErrs(e);
    return !Object.keys(e).length;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setErr(null);
    try {
      await api("/api/v1/auth/register", { body: f });
      router.push(f.role === "farmer" ? "/onboarding" : f.role === "expert" ? "/dashboard/expert" : "/onboarding");
    } catch (x) {
      const ae = x as ApiError;
      if (ae.details) setErrs(Object.fromEntries(ae.details.map((d) => [d.path, d.message])));
      setErr(ae.message);
      setBusy(false);
    }
  };
  return (
    <AuthShell title={t("auth.registerTitle")} subtitle={<>{t("auth.already")} <Link href="/login" className="text-leaf font-medium">{t("auth.signIn")}</Link></>}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2"><Field label={t("auth.fullName")} error={errs.name}><Input value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></Field></div>
        <Field label={t("auth.email")} error={errs.email}><Input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></Field>
        <Field label={t("auth.mobile")} error={errs.mobile}><Input value={f.mobile} onChange={(e) => set("mobile", e.target.value)} placeholder="+919876543210" autoComplete="tel" /></Field>
        <Field label={t("auth.password")} error={errs.password}><Input type="password" value={f.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" /></Field>
        <Field label={t("auth.confirm")} error={errs.confirmPassword}><Input type="password" value={f.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} autoComplete="new-password" /></Field>
        <Field label={t("auth.prefLang")}><Select value={f.language} onChange={(e) => set("language", e.target.value)}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</Select></Field>
        <Field label={t("auth.iAm")}><Select value={f.role} onChange={(e) => set("role", e.target.value)}><option value="farmer">{t("auth.farmer")}</option><option value="expert">Agricultural expert</option><option value="manager">Farm manager</option></Select></Field>
        <Field label={t("auth.state")}><Select value={f.state} onChange={(e) => set("state", e.target.value)}>{STATES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
        <Field label={t("auth.district")}><Input value={f.district} onChange={(e) => set("district", e.target.value)} /></Field>
        <label className="sm:col-span-2 flex items-start gap-2 text-sm">
          <input type="checkbox" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-1 accent-[#22c55e]" />
          <span>I agree to the <Link href="/terms" className="text-leaf">Terms of use</Link> and <Link href="/privacy" className="text-leaf">Privacy policy</Link>, including processing of my farm data to generate recommendations.{errs.consent && <span className="block text-xs text-crit">{errs.consent}</span>}</span>
        </label>
        {err && !Object.keys(errs).length && <p className="sm:col-span-2 rounded-xl bg-crit/10 p-3 text-sm text-red-700 dark:text-red-300">{err}</p>}
        <Button type="submit" size="lg" className="sm:col-span-2" loading={busy}><UserPlus className="size-4" />{t("auth.create")}</Button>
        <p className="sm:col-span-2 text-xs text-muted">Admin accounts are created by an existing administrator. Mobile OTP verification can be enabled with an SMS provider.</p>
      </form>
    </AuthShell>
  );
}
