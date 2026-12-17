import { z } from "zod";
import { audit, publicUser } from "@/lib/auth";
import { body, HttpError, ok, route } from "@/lib/api";
import { db, mutate } from "@/lib/db";

export const GET = route(async (req, { user }) => {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").toLowerCase();
  const role = sp.get("role");
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const size = 10;
  const d = db();
  // Demo admins manage the demo tenant only; real admins see real users only.
  let users = d.users.filter((u) => u.demo === user.demo);
  if (q) users = users.filter((u) => u.name.toLowerCase().includes(q) || u.email.includes(q));
  if (role) users = users.filter((u) => u.role === role);
  const total = users.length;
  const pageItems = users.slice((page - 1) * size, page * size).map((u) => ({ ...publicUser(u), farms: d.farms.filter((f) => f.ownerId === u.id).length }));
  return ok({ users: pageItems, total, page, pages: Math.max(1, Math.ceil(total / size)) });
}, { roles: ["admin"] });

const schema = z.object({ userId: z.string(), role: z.enum(["farmer", "expert", "manager", "admin"]).optional(), disabled: z.boolean().optional() });

export const PATCH = route(async (req, { user }) => {
  const b = await body(req, schema);
  if (b.userId === user.id) throw new HttpError(400, "self_change", "You cannot change your own role or status");
  mutate((d) => {
    const u = d.users.find((x) => x.id === b.userId && x.demo === user.demo);
    if (!u) throw new HttpError(404, "not_found", "User not found");
    if (b.role) u.role = b.role;
    if (b.disabled != null) u.disabled = b.disabled;
  });
  audit(user.id, "admin.update_user", b);
  return ok({ updated: true });
}, { roles: ["admin"] });
