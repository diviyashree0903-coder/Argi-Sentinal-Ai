"use client";
import { useT } from "@/components/i18n";
import { Eye, EyeOff, KeyRound, LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/client";

/** Seeded demo accounts (see src/lib/seed.ts). Demo data only — never real users. */
const DEMO_PASSWORD = "Demo@1234";
const DEMO_ACCOUNTS = [
  { role: "farmer", key: "auth.farmer", email: "farmer@demo.agrisentinel.ai" },
  { role: "expert", key: "auth.expert", email: "expert@demo.agrisentinel.ai" },
  { role: "manager", key: "auth.manager", email: "manager@demo.agrisentinel.ai" },
  { role: "admin", key: "auth.admin", email: "admin@demo.agrisentinel.ai" },
] as const;

export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}

function Login() {
  const { t } = useT();
  const router = useRouter();
  const sp = useSearchParams();
  const preset = DEMO_ACCOUNTS.find((a) => a.role === sp.get("demo"));
  const [f, setF] = useState({ identifier: preset?.email ?? "", password: preset ? DEMO_PASSWORD : "", remember: true });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(sp.get("expired") ? "Your session expired. Please sign in again." : null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.identifier.length < 3 || !f.password) return setErr("Enter your email or mobile number and password.");
    setBusy(true);
    setErr(null);
    try {
      await api("/api/v1/auth/login", { body: f });
      localStorage.removeItem("as-farm");
      const next = sp.get("next");
      const role = DEMO_ACCOUNTS.find((a) => a.email === f.identifier.trim().toLowerCase())?.role;
      const home = role === "expert" ? "/dashboard/expert" : role === "admin" ? "/dashboard/admin" : "/dashboard";
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : home);
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  };
  return (
    <AuthShell title={t("auth.welcome")} subtitle={<>{t("auth.newHere")} <Link href="/register" className="text-leaf font-medium">{t("auth.createAccount")}</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t("auth.identifier")}><Input autoComplete="username" value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} placeholder="you@farm.in or +91…" /></Field>
        <Field label={t("auth.password")}>
          <div className="relative">
            <Input type={show ? "text" : "password"} autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className="pr-11" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-muted" aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button>
          </div>
        </Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} className="accent-[#22c55e]" />{t("auth.remember")}</label>
          <Link href="/forgot-password" className="text-leaf">{t("auth.forgot")}</Link>
        </div>
        {err && <p className="rounded-xl bg-crit/10 p-3 text-sm text-red-700 dark:text-red-300">{err}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}><LogIn className="size-4" />{t("auth.signIn")}</Button>
        <Button type="button" variant="secondary" size="lg" className="w-full" disabled title="Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable">
          <svg viewBox="0 0 24 24" className="size-4"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z" /></svg>
          Continue with Google (not configured)
        </Button>
      </form>
      <div className="mt-8 rounded-2xl border border-dashed border-line p-4">
        <p className="flex items-center gap-2 text-sm font-medium"><KeyRound className="size-4 text-leaf" />{t("auth.demoAccess")}</p>
        <p className="text-xs text-muted mt-0.5">{t("auth.demoNote")}</p>
        <ul className="mt-3 divide-y divide-line text-sm">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.role} className="flex items-center gap-3 py-2">
              <span className="w-20 shrink-0 font-medium">{t(a.key)}</span>
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{a.email}</code>
              <button type="button" onClick={() => { setF({ ...f, identifier: a.email, password: DEMO_PASSWORD }); setErr(null); }} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs hover:bg-soft">{t("auth.use")}</button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">{t("auth.password")}: <code className="font-mono text-fg">{DEMO_PASSWORD}</code></p>
      </div>
    </AuthShell>
  );
}
