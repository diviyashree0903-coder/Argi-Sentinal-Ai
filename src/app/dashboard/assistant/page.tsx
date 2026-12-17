"use client";
import { useT } from "@/components/i18n";
import { Bot, ImagePlus, Mic, MicOff, Send, Stethoscope, Trash2, Volume2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NeedFarm, type FarmWithZones } from "@/components/app-shell";
import { Badge, Button, Card, cx, PageHeader, Select } from "@/components/ui";
import { api, useApi } from "@/lib/client";
import { LANGUAGES } from "@/lib/knowledge";
import type { ChatMessage } from "@/lib/types";

const SUGGESTED = [
  "Why are my tomato leaves turning yellow?",
  "Does Zone B require irrigation?",
  "What is the disease risk this week?",
  "Which farm zone needs immediate inspection?",
  "How can I reduce unnecessary pesticide usage?",
  "What's the weather outlook?",
];
const SPEECH: Record<string, string> = { en: "en-IN", ta: "ta-IN", kn: "kn-IN", te: "te-IN", hi: "hi-IN", ml: "ml-IN" };

export default function AssistantPage() {
  const { t } = useT();
  return (
    <>
      <PageHeader eyebrow={<Badge tone="violet"><Bot className="size-3" />AI farm assistant</Badge>} title={t("page.assistant.title")} subtitle={t("page.assistant.subtitle")} />
      <NeedFarm>{(farm) => <Chat farm={farm} />}</NeedFarm>
    </>
  );
}

type SR = { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; start: () => void; stop: () => void };

function Chat({ farm }: { farm: FarmWithZones }) {
  const { lang: uiLang } = useT();
  const hist = useApi<{ messages: ChatMessage[] }>(`/api/v1/ai/chat?farmId=${farm.id}`);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [lang, setLang] = useState<string>(uiLang);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<SR | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { if (hist.data) setMsgs(hist.data.messages); }, [hist.data]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, busy]);

  const send = async (q: string) => {
    if (!q.trim() || busy) return;
    setText("");
    setMsgs((m) => [...m, { role: "user", text: q, at: new Date().toISOString() }]);
    setBusy(true);
    try {
      const r = await api<{ reply: string }>("/api/v1/ai/chat", { body: { farmId: farm.id, message: q, language: lang } });
      setMsgs((m) => [...m, { role: "assistant", text: r.reply, at: new Date().toISOString() }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", text: `⚠️ ${(e as Error).message}`, at: new Date().toISOString() }]);
    } finally { setBusy(false); }
  };

  const voice = () => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) return alert("Voice input is not supported in this browser. Try Chrome on Android.");
    if (listening) { rec.current?.stop(); return; }
    const r = new Ctor();
    r.lang = SPEECH[lang] ?? "en-IN";
    r.interimResults = false;
    r.onresult = (e) => setText(e.results[0][0].transcript);
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  const speak = (t: string) => {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/[*_#]/g, ""));
    u.lang = SPEECH[lang] ?? "en-IN";
    speechSynthesis.speak(u);
  };

  const clear = async () => {
    await api(`/api/v1/ai/chat?farmId=${farm.id}`, { method: "DELETE" });
    setMsgs([]);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Card className="flex flex-col h-[calc(100vh-260px)] min-h-[480px]">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <div className="grid size-8 place-items-center rounded-full bg-forest text-lime"><Bot className="size-4" /></div>
          <div className="text-sm"><b>AgriSentinel assistant</b><p className="text-xs text-muted">Context: {farm.name} · {farm.zones.length} zones</p></div>
          <Select value={lang} onChange={(e) => setLang(e.target.value)} className="ml-auto h-8 w-auto rounded-full text-xs" aria-label="Language">{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</Select>
          <button onClick={clear} className="grid size-8 place-items-center rounded-full hover:bg-soft text-muted" title="Clear conversation"><Trash2 className="size-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {msgs.length === 0 && !busy && (
            <div className="h-full grid place-items-center text-center">
              <div><Bot className="size-10 mx-auto text-leaf" /><p className="font-display text-3xl mt-2">How can I help today?</p><p className="text-sm text-muted">Pick a question on the right, or type or speak your own.</p></div>
            </div>
          )}
          {msgs.map((m, k) => (
            <div key={k} className={cx("flex gap-2", m.role === "user" && "justify-end")}>
              <div className={cx("max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed", m.role === "user" ? "bg-forest text-cream rounded-br-md" : "bg-soft rounded-bl-md")}>
                <Rich text={m.text} />
                {m.role === "assistant" && <button onClick={() => speak(m.text)} className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-fg"><Volume2 className="size-3" />Listen</button>}
              </div>
            </div>
          ))}
          {busy && <div className="flex gap-1 px-4"><span className="size-2 rounded-full bg-leaf animate-bounce" /><span className="size-2 rounded-full bg-leaf animate-bounce [animation-delay:.15s]" /><span className="size-2 rounded-full bg-leaf animate-bounce [animation-delay:.3s]" /></div>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2 border-t border-line p-3">
          <Link href="/dashboard/scanner" className="grid size-10 place-items-center rounded-full hover:bg-soft text-muted" title="Upload a leaf image (opens scanner)"><ImagePlus className="size-4" /></Link>
          <button type="button" onClick={voice} className={cx("grid size-10 place-items-center rounded-full", listening ? "bg-crit text-white" : "hover:bg-soft text-muted")} title="Voice input">{listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}</button>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about irrigation, disease risk, a zone…" className="flex-1 h-10 rounded-full border border-line bg-card px-4 text-sm outline-none focus:border-leaf" maxLength={1000} />
          <Button type="submit" disabled={!text.trim() || busy} className="size-10 !px-0"><Send className="size-4" /></Button>
        </form>
      </Card>
      <div className="space-y-4">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-muted mb-2">Suggested questions</p>
          <div className="space-y-1.5">{SUGGESTED.map((s) => <button key={s} onClick={() => send(s)} className="w-full text-left rounded-xl border border-line px-3 py-2 text-sm hover:border-leaf/50 hover:bg-soft transition">{s}</button>)}</div>
        </Card>
        <Card className="p-4 text-sm space-y-2">
          <p className="font-semibold">Need a human?</p>
          <p className="text-muted">Escalate to an agricultural expert with your scans and zone data attached.</p>
          <Button href="/dashboard/consult" variant="secondary" size="sm"><Stethoscope className="size-4" />Talk to an expert</Button>
        </Card>
        <p className="text-xs text-muted px-1">Voice input and read-aloud use your browser&apos;s speech engine. Regional-language answers currently translate the greeting and caveats; full translation needs an LLM connection (see README).</p>
      </div>
    </div>
  );
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <p key={i} className={line ? "" : "h-2"}>
          {line.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).map((part, j) =>
            part.startsWith("**") ? <b key={j}>{part.slice(2, -2)}</b> : part.startsWith("_") && part.endsWith("_") && part.length > 2 ? <i key={j} className="text-muted">{part.slice(1, -1)}</i> : part,
          )}
        </p>
      ))}
    </>
  );
}
