import { z } from "zod";
import { body, fail, ipOf, ok, publicRoute } from "@/lib/api";
import { id, mutate, now } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

const schema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email(), message: z.string().trim().min(10).max(2000), website: z.string().max(0).optional() });

export const POST = publicRoute(async (req) => {
  const rl = rateLimit("contact:" + ipOf(req), 5, 3600000);
  if (!rl.ok) return fail(429, "rate_limited", "Too many messages, please try later");
  const b = await body(req, schema);
  mutate((d) => d.contact_messages.push({ id: id("cm_"), name: b.name, email: b.email, message: b.message, at: now() }));
  return ok({ received: true }, 201);
});
