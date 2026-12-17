import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { audit } from "@/lib/auth";
import { ok, publicRoute, route } from "@/lib/api";
import { db, id, mutate, sha256 } from "@/lib/db";

/** Send a verification link. Without an email provider, the link is logged (and returned in development). */
export const POST = route(async (req, { user }) => {
  if (user.emailVerified) return ok({ message: "Email already verified" });
  const raw = crypto.randomBytes(24).toString("base64url");
  mutate((d) => d.reset_tokens.push({ id: id("ev_"), userId: user.id, tokenHash: sha256("verify:" + raw), expiresAt: new Date(Date.now() + 24 * 3600000).toISOString(), used: false }));
  const url = `${req.nextUrl.origin}/api/v1/auth/verify-email?token=${raw}`;
  console.info(`[verify-email] ${user.email}: ${url}`);
  return ok({ message: "Verification link sent", devVerifyUrl: process.env.NODE_ENV !== "production" ? url : undefined });
});

export const GET = publicRoute(async (req) => {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const rec = db().reset_tokens.find((t) => t.tokenHash === sha256("verify:" + token));
  if (!rec || rec.used || new Date(rec.expiresAt).getTime() < Date.now()) return NextResponse.redirect(new URL("/dashboard/settings?verified=0", req.url));
  mutate((d) => {
    const u = d.users.find((x) => x.id === rec.userId);
    if (u) u.emailVerified = true;
    const t = d.reset_tokens.find((x) => x.id === rec.id);
    if (t) t.used = true;
  });
  audit(rec.userId, "auth.email_verified");
  return NextResponse.redirect(new URL("/dashboard/settings?verified=1", req.url));
});
