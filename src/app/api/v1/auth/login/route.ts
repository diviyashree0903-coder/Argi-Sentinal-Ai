import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, issueSession, publicUser } from "@/lib/auth";
import { body, fail, ipOf, publicRoute } from "@/lib/api";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

const DUMMY = bcrypt.hashSync("timing-equaliser", 10);
const schema = z.object({ identifier: z.string().trim().min(3), password: z.string().min(1), remember: z.boolean().optional() });

export const POST = publicRoute(async (req) => {
  const rl = rateLimit("login:" + ipOf(req), 20, 15 * 60000);
  if (!rl.ok) return fail(429, "rate_limited", `Too many attempts. Try again in ${rl.retryAfter}s`);
  const b = await body(req, schema);
  const ident = b.identifier.toLowerCase();
  const user = db().users.find((u) => u.email === ident || (u.mobile && u.mobile === b.identifier));
  const valid = user ? await bcrypt.compare(b.password, user.passwordHash) : await bcrypt.compare(b.password, DUMMY);
  if (!user || !valid) {
    audit(user?.id, "auth.login_failed", { identifier: ident }, ipOf(req));
    return fail(401, "invalid_credentials", "Email/mobile or password is incorrect");
  }
  if (user.disabled) return fail(403, "account_disabled", "This account has been disabled");
  audit(user.id, "auth.login", {}, ipOf(req));
  const res = NextResponse.json({ ok: true, data: { user: publicUser(user) } });
  await issueSession(res, user, !!b.remember);
  return res;
});
