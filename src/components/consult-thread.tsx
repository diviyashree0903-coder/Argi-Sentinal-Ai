"use client";
import { CalendarClock, CheckCircle2, Send, UserCheck } from "lucide-react";
import { useState } from "react";
import { api, ago, fmtDate } from "@/lib/client";
import type { Consultation, Scan } from "@/lib/types";
import { useApp } from "./app-shell";
import { Badge, Button, Card, cx, DataTag, Input } from "./ui";

export type ConsultRow = Consultation & { farmName?: string; zoneName?: string; farmerName?: string; expertName?: string; scan?: Scan };

export function ConsultThread({ c, onChange }: { c: ConsultRow; onChange: () => void }) {
  const { user } = useApp();
  const [text, setText] = useState("");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const isExpert = user?.role === "expert" || user?.role === "admin";
  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    await api(`/api/v1/consultations/${c.id}`, { method: "PATCH", body }).catch((e) => alert(e.message));
    setBusy(false);
    setText("");
    onChange();
  };
  return (
    <Card className="flex flex-col">
      <div className="border-b border-line p-4">
        <div className="flex flex-wrap items-center gap-2">
          <b>{c.subject}</b>
          <Badge tone={c.status === "resolved" ? "green" : c.status === "in_review" ? "blue" : "amber"}>{c.status.replace("_", " ")}</Badge>
          {c.scheduledFor && <Badge tone="violet"><CalendarClock className="size-3" />{fmtDate(c.scheduledFor, true)}</Badge>}
        </div>
        <p className="text-xs text-muted mt-1">{c.farmName} · {c.zoneName ?? "whole farm"} · farmer {c.farmerName} · expert {c.expertName ?? "unassigned"}</p>
      </div>
      {c.scan && (
        <div className="flex gap-3 border-b border-line p-4 bg-soft/50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.scan.thumbnail} alt="" className="size-20 rounded-xl object-cover" />
          <div className="text-sm">
            <p className="font-medium">{c.scan.result.category}</p>
            <p className="text-xs text-muted">AI confidence {Math.round(c.scan.result.confidence * 100)}% · {c.scan.result.modelVersion}</p>
            <div className="mt-1">{c.scan.review ? <DataTag kind="reviewed" /> : <DataTag kind="ai" />}</div>
          </div>
        </div>
      )}
      <div className="flex-1 space-y-3 p-4 max-h-96 overflow-y-auto">
        {c.messages.map((m, k) => (
          <div key={k} className={cx("flex", m.from === user?.id && "justify-end")}>
            <div className={cx("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm", m.from === user?.id ? "bg-forest text-cream" : m.role === "expert" ? "bg-leaf/10" : "bg-soft")}>
              <p className="text-[11px] opacity-70 mb-0.5">{m.fromName} · {ago(m.at)}</p>
              {m.text}
            </div>
          </div>
        ))}
      </div>
      {c.status !== "resolved" && (
        <div className="border-t border-line p-3 space-y-2">
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) patch({ message: text }); }} className="flex gap-2">
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply…" />
            <Button type="submit" loading={busy} disabled={!text.trim()}><Send className="size-4" /></Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {isExpert && !c.expertId && <Button size="sm" variant="secondary" onClick={() => patch({ assignToMe: true })}><UserCheck className="size-3.5" />Assign to me</Button>}
            {isExpert && (
              <span className="inline-flex gap-1">
                <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="h-8 rounded-full border border-line bg-card px-3 text-xs" />
                <Button size="sm" variant="secondary" disabled={!when} onClick={() => patch({ scheduledFor: new Date(when).toISOString() })}><CalendarClock className="size-3.5" />Schedule</Button>
              </span>
            )}
            <Button size="sm" variant="ghost" onClick={() => patch({ status: "resolved" })}><CheckCircle2 className="size-3.5" />Mark resolved</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
