"use client";
import { Send } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "@/lib/client";
import { Button, Field, Input, Textarea } from "../ui";

export function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    setErr(null);
    setErrs({});
    try {
      await api("/api/v1/contact", { body: f });
      setState("done");
    } catch (x) {
      const ae = x as ApiError;
      if (ae.details) setErrs(Object.fromEntries(ae.details.map((d) => [d.path, d.message])));
      setErr(ae.message);
      setState("idle");
    }
  };
  if (state === "done") return <div className="rounded-3xl bg-leaf/10 p-8 text-center"><p className="font-display text-3xl">Thank you!</p><p className="text-muted mt-2">We received your message and will get back to you.</p></div>;
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={errs.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
        <Field label="Email" error={errs.email}><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
      </div>
      <Field label="How can we help?" error={errs.message}><Textarea rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} required /></Field>
      <input tabIndex={-1} autoComplete="off" className="hidden" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} aria-hidden />
      {err && !Object.keys(errs).length && <p className="text-sm text-crit">{err}</p>}
      <Button type="submit" size="lg" loading={state === "busy"}><Send className="size-4" />Send message</Button>
    </form>
  );
}
