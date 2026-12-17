"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/client";

export default function ResetPage() {
  return <Suspense><Reset /></Suspense>;
}

function Reset() {
  const token = useSearchParams().get("token") ?? "";
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw !== pw2) return setErr("Passwords do not match");
    setBusy(true);
    setErr(null);
    try { await api("/api/v1/auth/reset-password", { body: { token, password: pw } }); setDone(true); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Choose a new password">
      {done ? <p className="rounded-2xl bg-leaf/10 p-5 text-sm">Password updated. All other sessions were signed out. <Link href="/login" className="text-leaf font-medium">Sign in</Link></p> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="New password" hint="At least 8 characters, with an uppercase letter and a number"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Confirm password"><Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>
          {err && <p className="text-sm text-crit">{err}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!token}>Update password</Button>
          {!token && <p className="text-xs text-crit">Missing reset token. Use the link from your email.</p>}
        </form>
      )}
    </AuthShell>
  );
}
