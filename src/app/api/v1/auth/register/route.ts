import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, issueSession, publicUser } from "@/lib/auth";
import { body, fail, ipOf, publicRoute } from "@/lib/api";
import { db, id, mutate, now } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";
import { defaultPrefs } from "@/lib/seed";
import type { User } from "@/lib/types";

const schema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email(),
    mobile: z.string().trim().regex(/^\+?[0-9]{10,14}$/, "Enter a valid mobile number").optional().or(z.literal("")),
    password: z.string().min(8).max(100).regex(/[A-Z]/, "Needs an uppercase letter").regex(/[0-9]/, "Needs a number"),
    confirmPassword: z.string(),
    language: z.string().default("en"),
    state: z.string().trim().max(60).optional(),
    district: z.string().trim().max(60).optional(),
    role: z.enum(["farmer", "expert", "manager"]),
    consent: z.literal(true, { message: "You must accept the terms and privacy policy" }),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export const POST = publicRoute(async (req) => {
  const rl = rateLimit("register:" + ipOf(req), 10, 15 * 60000);
  if (!rl.ok) return fail(429, "rate_limited", `Too many attempts. Try again in ${rl.retryAfter}s`);
  const b = await body(req, schema);
  if (db().users.some((u) => u.email === b.email)) return fail(409, "email_taken", "An account with this email already exists");
  const user: User = {
    id: id("u_"),
    name: b.name,
    email: b.email,
    mobile: b.mobile || undefined,
    passwordHash: await bcrypt.hash(b.password, 11),
    role: b.role,
    language: b.language,
    state: b.state,
    district: b.district,
    demo: false,
    onboarded: b.role !== "farmer",
    emailVerified: false,
    preferences: { ...defaultPrefs },
    createdAt: now(),
  };
  mutate((d) => {
    d.users.push(user);
    d.notifications.push({ id: id("n_"), userId: user.id, category: "system", title: "Welcome to AgriSentinel AI", body: "Verify your email and set up your first farm to begin monitoring.", read: false, createdAt: now() });
  });
  audit(user.id, "auth.register", { role: user.role }, ipOf(req));
  const res = NextResponse.json({ ok: true, data: { user: publicUser(user) } }, { status: 201 });
  await issueSession(res, user);
  return res;
});
