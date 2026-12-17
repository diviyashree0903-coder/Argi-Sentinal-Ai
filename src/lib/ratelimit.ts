const buckets = new Map<string, { count: number; reset: number }>();

/** Fixed-window in-memory limiter. Replace with Redis for multi-instance deployments. */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const t = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < t) {
    buckets.set(key, { count: 1, reset: t + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.count++;
  if (b.count > limit) return { ok: false, retryAfter: Math.ceil((b.reset - t) / 1000) };
  return { ok: true, retryAfter: 0 };
}
