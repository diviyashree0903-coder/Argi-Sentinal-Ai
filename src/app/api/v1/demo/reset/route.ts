import { audit } from "@/lib/auth";
import { HttpError, ok, route } from "@/lib/api";
import { resetDemo } from "@/lib/db";

export const POST = route(async (_req, { user }) => {
  if (!user.demo) throw new HttpError(403, "forbidden", "Only demo accounts can reset demo data");
  resetDemo();
  audit(user.id, "demo.reset");
  return ok({ reset: true });
});
