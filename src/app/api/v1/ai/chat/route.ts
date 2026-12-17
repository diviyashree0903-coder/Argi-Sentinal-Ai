import { z } from "zod";
import { answer } from "@/lib/assistant";
import { body, farmFor, ok, route } from "@/lib/api";
import { farmIntel } from "@/lib/conditions";
import { db, id, mutate, now } from "@/lib/db";

const schema = z.object({ farmId: z.string(), message: z.string().trim().min(1).max(1000), language: z.string().default("en") });

export const GET = route(async (req, { user }) => {
  const farmId = req.nextUrl.searchParams.get("farmId");
  const s = db().chat_sessions.find((c) => c.userId === user.id && c.farmId === farmId);
  return ok({ messages: s?.messages ?? [] });
});

export const POST = route(async (req, { user }) => {
  const b = await body(req, schema);
  const farm = farmFor(user, b.farmId);
  const intel = await farmIntel(farm);
  const reply = answer(b.message, b.language, farm, intel.zones, intel.weather);
  mutate((d) => {
    let s = d.chat_sessions.find((c) => c.userId === user.id && c.farmId === farm.id);
    if (!s) {
      s = { id: id("cs_"), userId: user.id, farmId: farm.id, language: b.language, messages: [], updatedAt: now() };
      d.chat_sessions.push(s);
    }
    s.messages.push({ role: "user", text: b.message, at: now() }, { role: "assistant", text: reply.text, at: now() });
    s.messages = s.messages.slice(-60);
    s.updatedAt = now();
  });
  return ok({ reply: reply.text, sources: reply.sources });
});

export const DELETE = route(async (req, { user }) => {
  const farmId = req.nextUrl.searchParams.get("farmId");
  mutate((d) => (d.chat_sessions = d.chat_sessions.filter((c) => !(c.userId === user.id && c.farmId === farmId))));
  return ok({ cleared: true });
});
