import crypto from "node:crypto";
import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, fail, ipOf, ok, publicRoute } from "@/lib/api";
import { db, id, mutate, sha256 } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

const schema = z.object({ email: z.string().trim().toLowerCase().email() });

export const POST = publicRoute(async (req) => {
  const rl = rateLimit("forgot:" + ipOf(req), 5, 15 * 60000);
  if (!rl.ok) return fail(429, "rate_limited", `Too many requests. Try again in ${rl.retryAfter}s`);
  const { email } = await body(req, schema);
  const user = db().users.find((u) => u.email === email && !u.demo);
  let devResetUrl: string | undefined;
  if (user) {
    const raw = crypto.randomBytes(24).toString("base64url");
    mutate((d) => d.reset_tokens.push({ id: id("pr_"), userId: user.id, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + 30 * 60000).toISOString(), used: false }));
    audit(user.id, "auth.forgot_password", {}, ipOf(req));
    const url = `${req.nextUrl.origin}/reset-password?token=${raw}`;
    // No email provider configured in the MVP: log the link server-side and expose it only in development.
    console.info(`[password-reset] ${email}: ${url}`);
    if (process.env.NODE_ENV !== "production") devResetUrl = url;
  }
  // Same response whether or not the account exists (prevents account enumeration).
  return ok({ message: "If an account exists for this email, a reset link has been sent.", devResetUrl });
});
