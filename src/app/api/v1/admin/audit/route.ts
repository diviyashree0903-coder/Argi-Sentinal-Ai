import { ok, route } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = route(async (req, { user }) => {
  const q = (req.nextUrl.searchParams.get("q") ?? "").toLowerCase();
  const d = db();
  const tenant = new Set(d.users.filter((u) => u.demo === user.demo).map((u) => u.id));
  const logs = d.audit_logs.filter((l) => (!l.userId || tenant.has(l.userId)) && (!q || l.action.includes(q))).slice(-200).reverse().map((l) => ({ ...l, userName: d.users.find((u) => u.id === l.userId)?.name }));
  return ok({ logs });
}, { roles: ["admin"] });
