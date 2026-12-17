"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/client";

export default function ForgotPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ message: string; devResetUrl?: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try { setRes(await api("/api/v1/auth/forgot-password", { body: { email } })); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Reset password" subtitle={<>Remembered it? <Link href="/login" className="text-leaf font-medium">Sign in</Link></>}>
      {res ? (
        <div className="rounded-2xl bg-leaf/10 p-5 text-sm space-y-2">
          <p>{res.message}</p>
          {res.devResetUrl && <p className="text-xs text-muted">Development mode, no email provider configured: <a href={res.devResetUrl} className="text-leaf underline break-all">open reset link</a></p>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Account email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          {err && <p className="text-sm text-crit">{err}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>Send reset link</Button>
        </form>
      )}
    </AuthShell>
  );
}
