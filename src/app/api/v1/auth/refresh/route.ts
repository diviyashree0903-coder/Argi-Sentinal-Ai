import { NextResponse, type NextRequest } from "next/server";
import { clearSession, rotateRefresh } from "@/lib/auth";
import { REFRESH_COOKIE } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true, data: { refreshed: true } });
  const user = await rotateRefresh(res, req.cookies.get(REFRESH_COOKIE)?.value);
  if (!user) {
    const r = NextResponse.json({ ok: false, error: { code: "session_expired", message: "Please sign in again" } }, { status: 401 });
    clearSession(r);
    return r;
  }
  return res;
}

/** Used by proxy.ts: rotate tokens, then send the browser back where it was going. */
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next") || "/dashboard";
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const res = NextResponse.redirect(new URL(safe, req.url));
  const user = await rotateRefresh(res, req.cookies.get(REFRESH_COOKIE)?.value);
  if (!user) {
    const r = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(safe)}&expired=1`, req.url));
    clearSession(r);
    return r;
  }
  return res;
}
