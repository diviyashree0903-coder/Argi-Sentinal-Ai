"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: { path: string; message: string }[]) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;
async function refresh() {
  refreshing ??= fetch("/api/v1/auth/refresh", { method: "POST" }).then((r) => r.ok).finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

/** Fetch wrapper: JSON in/out, standard error envelope, transparent access-token refresh. */
export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; retry?: boolean } = {}): Promise<T> {
  const res = await fetch(path.startsWith("/") ? path : `/api/v1/${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "content-type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  if (res.status === 401 && opts.retry !== false && !path.includes("/auth/")) {
    if (await refresh()) return api<T>(path, { ...opts, retry: false });
    if (typeof window !== "undefined") window.location.href = `/login?next=${encodeURIComponent(location.pathname)}&expired=1`;
  }
  const j = await res.json().catch(() => null);
  if (!res.ok || !j?.ok) throw new ApiError(res.status, j?.error?.code ?? "network", j?.error?.message ?? "Network error — check your connection", j?.error?.details);
  // cache GETs for offline use
  if (!opts.body && typeof window !== "undefined") {
    try {
      localStorage.setItem("as-cache:" + path, JSON.stringify({ at: Date.now(), data: j.data }));
    } catch {}
  }
  return j.data as T;
}

export function cached<T>(path: string): { at: number; data: T } | null {
  try {
    const raw = localStorage.getItem("as-cache:" + path);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Minimal data hook with polling, offline cache fallback and manual reload. */
export function useApi<T>(path: string | null, opts: { poll?: number } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [stale, setStale] = useState<number | null>(null);
  const alive = useRef(true);

  const load = useCallback(async (quiet = false) => {
    if (!path) return;
    if (!quiet) setLoading(true);
    try {
      const d = await api<T>(path);
      if (!alive.current) return;
      setData(d);
      setError(null);
      setStale(null);
    } catch (e) {
      if (!alive.current) return;
      const c = cached<T>(path);
      if (c && (e as ApiError).code === "network") {
        setData(c.data);
        setStale(c.at);
      } else setError((e as Error).message);
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    alive.current = true;
    load();
    if (!opts.poll) return () => void (alive.current = false);
    const t = setInterval(() => document.visibilityState === "visible" && load(true), opts.poll);
    return () => {
      alive.current = false;
      clearInterval(t);
    };
  }, [load, opts.poll]);

  return { data, error, loading, stale, reload: load, setData };
}

export const fmtDate = (s: string | number | Date, withTime = false) =>
  new Date(s).toLocaleString(undefined, withTime ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" });

export const ago = (s: string | number) => {
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
};
