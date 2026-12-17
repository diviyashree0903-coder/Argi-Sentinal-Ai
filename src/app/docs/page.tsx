"use client";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui";

type Spec = { info: { title: string; description: string }; paths: Record<string, Record<string, { summary: string; tags: string[]; security: unknown[] }>> };
const M: Record<string, "green" | "blue" | "amber" | "red"> = { get: "blue", post: "green", patch: "amber", delete: "red" };

export default function Docs() {
  const [spec, setSpec] = useState<Spec | null>(null);
  useEffect(() => { fetch("/api/v1/openapi").then((r) => r.json()).then(setSpec); }, []);
  const ops = spec ? Object.entries(spec.paths).flatMap(([p, ms]) => Object.entries(ms).map(([m, o]) => ({ p, m, ...o }))) : [];
  const tags = [...new Set(ops.map((o) => o.tags[0]))];
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <Logo />
      <h1 className="mt-10 font-display text-5xl">API reference</h1>
      <p className="mt-2 text-muted">{spec?.info.description} Base URL <code>/api/v1</code>. Machine-readable OpenAPI 3.1: <a className="text-leaf underline" href="/api/v1/openapi">/api/v1/openapi</a></p>
      {tags.map((t) => (
        <section key={t} className="mt-8">
          <h2 className="font-semibold text-lg">{t}</h2>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card">
            {ops.filter((o) => o.tags[0] === t).map((o) => (
              <div key={o.m + o.p} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <Badge tone={M[o.m]} className="w-16 justify-center uppercase">{o.m}</Badge>
                <code className="font-mono">{o.p}</code>
                <span className="text-muted">{o.summary}</span>
                {o.security.length === 0 && <Badge className="ml-auto">public</Badge>}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
