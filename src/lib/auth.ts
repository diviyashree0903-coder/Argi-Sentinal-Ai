import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db, id, mutate, now, sha256 } from "./db";
import { ACCESS_COOKIE, ACCESS_TTL_SEC, REFRESH_COOKIE, signAccess, verifyAccess } from "./jwt";
import type { User } from "./types";

const REFRESH_TTL_DAYS = 7;
const REFRESH_TTL_REMEMBER_DAYS = 30;
const secure = process.env.NODE_ENV === "production";

export function publicUser(u: User) {
  const { passwordHash: _ph, ...rest } = u;
  void _ph;
  return rest;
}

/** Create an access token + rotating refresh token and attach both as HTTP-only cookies. */
export async function issueSession(res: NextResponse, user: User, remember = false, family?: string) {
  const access = await signAccess({ sub: user.id, role: user.role, name: user.name, demo: user.demo });
  const raw = crypto.randomBytes(32).toString("base64url");
  const days = remember ? REFRESH_TTL_REMEMBER_DAYS : REFRESH_TTL_DAYS;
  const rec = {
    id: id("rt_"),
    userId: user.id,
    tokenHash: sha256(raw),
    family: family ?? id("fam_"),
    expiresAt: new Date(Date.now() + days * 86400000).toISOString(),
    createdAt: now(),
  };
  mutate((d) => {
    d.refresh_tokens.push(rec);
    // prune expired / revoked tokens
    const t = Date.now();
    d.refresh_tokens = d.refresh_tokens.filter((x) => new Date(x.expiresAt).getTime() > t && (!x.revokedAt || t - new Date(x.revokedAt).getTime() < 86400000));
  });
  res.cookies.set(ACCESS_COOKIE, access, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: ACCESS_TTL_SEC });
  res.cookies.set(REFRESH_COOKIE, `${rec.id}.${raw}`, { httpOnly: true, sameSite: "lax", secure, path: "/api/v1/auth", maxAge: days * 86400 });
  res.cookies.set("as_role", user.role, { httpOnly: false, sameSite: "lax", secure, path: "/", maxAge: days * 86400 });
  return rec;
}

/**
 * Rotate a refresh token. Reuse of an already-rotated token revokes the whole
 * token family (likely theft), forcing re-login.
 */
export async function rotateRefresh(res: NextResponse, cookieValue: string | undefined): Promise<User | null> {
  if (!cookieValue) return null;
  const [rid, raw] = cookieValue.split(".");
  const d = db();
  const rec = d.refresh_tokens.find((t) => t.id === rid);
  if (!rec || rec.tokenHash !== sha256(raw ?? "")) return null;
  if (rec.revokedAt) {
    mutate((x) => x.refresh_tokens.forEach((t) => t.family === rec.family && !t.revokedAt && (t.revokedAt = now())));
    audit(rec.userId, "auth.refresh_reuse_detected", { family: rec.family });
    return null;
  }
  if (new Date(rec.expiresAt).getTime() < Date.now()) return null;
  const user = d.users.find((u) => u.id === rec.userId && !u.disabled);
  if (!user) return null;
  const remember = new Date(rec.expiresAt).getTime() - new Date(rec.createdAt).getTime() > REFRESH_TTL_DAYS * 86400000 + 1000;
  const next = await issueSession(res, user, remember, rec.family);
  mutate((x) => {
    const r = x.refresh_tokens.find((t) => t.id === rec.id);
    if (r) {
      r.revokedAt = now();
      r.replacedBy = next.id;
    }
  });
  return user;
}

export function clearSession(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { path: "/api/v1/auth", maxAge: 0 });
  res.cookies.set("as_role", "", { path: "/", maxAge: 0 });
}

export async function revokeRefresh(cookieValue: string | undefined) {
  if (!cookieValue) return;
  const [rid] = cookieValue.split(".");
  mutate((d) => {
    const r = d.refresh_tokens.find((t) => t.id === rid);
    if (r && !r.revokedAt) r.revokedAt = now();
  });
}

/** Current user from the access-token cookie (route handlers / server components). */
export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const claims = await verifyAccess(jar.get(ACCESS_COOKIE)?.value);
  if (!claims) return null;
  const u = db().users.find((x) => x.id === claims.sub);
  return u && !u.disabled ? u : null;
}

export function audit(userId: string | undefined, action: string, meta?: Record<string, unknown>, ip?: string) {
  mutate((d) => {
    d.audit_logs.push({ id: id("al_"), userId, action, meta, ip, at: now() });
  });
}
