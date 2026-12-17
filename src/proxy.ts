import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, verifyAccess } from "@/lib/jwt";

const ROLE_ROUTES: { prefix: string; roles: string[] }[] = [
  { prefix: "/dashboard/admin", roles: ["admin"] },
  { prefix: "/dashboard/expert", roles: ["expert", "admin"] },
];

/** Protect app routes. Expired access tokens are silently refreshed via the rotation endpoint. */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const claims = await verifyAccess(req.cookies.get(ACCESS_COOKIE)?.value);
  if (!claims) {
    const next = encodeURIComponent(pathname + search);
    if (req.cookies.get(REFRESH_COOKIE) || req.cookies.get("as_role")) {
      return NextResponse.redirect(new URL(`/api/v1/auth/refresh?next=${next}`, req.url));
    }
    return NextResponse.redirect(new URL(`/login?next=${next}`, req.url));
  }
  const rule = ROLE_ROUTES.find((r) => pathname.startsWith(r.prefix));
  if (rule && !rule.roles.includes(claims.role)) return NextResponse.redirect(new URL("/dashboard?denied=1", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/onboarding/:path*", "/onboarding", "/report/:path*"] };
