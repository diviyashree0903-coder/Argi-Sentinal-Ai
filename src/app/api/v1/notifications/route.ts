import { z } from "zod";
import { body, ok, route } from "@/lib/api";
import { db, mutate } from "@/lib/db";

export const GET = route(async (_req, { user }) => {
  return ok({ notifications: db().notifications.filter((n) => n.userId === user.id).slice(-100).reverse() });
});

const schema = z.object({ ids: z.array(z.string()).optional(), all: z.boolean().optional() });

export const PATCH = route(async (req, { user }) => {
  const b = await body(req, schema);
  mutate((d) => d.notifications.forEach((n) => n.userId === user.id && (b.all || b.ids?.includes(n.id)) && (n.read = true)));
  return ok({ updated: true });
});
