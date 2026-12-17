import type { ReactNode } from "react";
import { Logo } from "./logo";

export function Legal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Logo />
      <h1 className="mt-10 font-display text-5xl">{title}</h1>
      <p className="mt-2 text-sm text-muted">Hackathon prototype. Have this reviewed by counsel before production use.</p>
      <div className="mt-8 space-y-4 leading-relaxed [&_h2]:mt-8 [&_h2]:font-semibold [&_h2]:text-lg">{children}</div>
    </div>
  );
}
