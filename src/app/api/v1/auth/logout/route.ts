import { NextResponse, type NextRequest } from "next/server";
import { audit, clearSession, currentUser, revokeRefresh } from "@/lib/auth";
import { REFRESH_COOKIE } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  const user = await currentUser();
  await revokeRefresh(req.cookies.get(REFRESH_COOKIE)?.value);
  if (user) audit(user.id, "auth.logout");
  const res = NextResponse.json({ ok: true, data: { loggedOut: true } });
  clearSession(res);
  return res;
}
