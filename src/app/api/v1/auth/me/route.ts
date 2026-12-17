import { z } from "zod";
import { audit, publicUser } from "@/lib/auth";
import { body, ok, route } from "@/lib/api";
import { db, mutate } from "@/lib/db";

export const GET = route(async (_req, { user }) => {
  const d = db();
  const unread = d.notifications.filter((n) => n.userId === user.id && !n.read).length;
  return ok({ user: publicUser(user), unread });
});

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  mobile: z.string().trim().max(15).optional(),
  language: z.string().optional(),
  state: z.string().max(60).optional(),
  district: z.string().max(60).optional(),
  onboarded: z.boolean().optional(),
  preferences: z.object({ diseaseAlerts: z.boolean(), weatherAlerts: z.boolean(), irrigationReminders: z.boolean(), nutrientMonitoring: z.boolean(), lowBandwidth: z.boolean() }).partial().optional(),
});

export const PATCH = route(async (req, { user }) => {
  const b = await body(req, schema);
  const updated = mutate((d) => {
    const u = d.users.find((x) => x.id === user.id)!;
    const { preferences, ...rest } = b;
    Object.assign(u, rest);
    if (preferences) u.preferences = { ...u.preferences, ...preferences };
    return u;
  });
  audit(user.id, "user.update_profile", { fields: Object.keys(b) });
  return ok({ user: publicUser(updated) });
});
