import bcrypt from "bcryptjs";
import { z } from "zod";
import { audit } from "@/lib/auth";
import { body, fail, ok, publicRoute } from "@/lib/api";
import { db, mutate, now, sha256 } from "@/lib/db";

const schema = z.object({ token: z.string().min(10), password: z.string().min(8).regex(/[A-Z]/, "Needs an uppercase letter").regex(/[0-9]/, "Needs a number") });

export const POST = publicRoute(async (req) => {
  const b = await body(req, schema);
  const rec = db().reset_tokens.find((t) => t.tokenHash === sha256(b.token));
  if (!rec || rec.used || new Date(rec.expiresAt).getTime() < Date.now()) return fail(400, "invalid_token", "This reset link is invalid or has expired");
  const hash = await bcrypt.hash(b.password, 11);
  mutate((d) => {
    const u = d.users.find((x) => x.id === rec.userId);
    if (u) u.passwordHash = hash;
    const t = d.reset_tokens.find((x) => x.id === rec.id);
    if (t) t.used = true;
    // revoke all sessions after a password change
    d.refresh_tokens.forEach((r) => r.userId === rec.userId && !r.revokedAt && (r.revokedAt = now()));
  });
  audit(rec.userId, "auth.reset_password");
  return ok({ message: "Password updated. Please sign in." });
});
