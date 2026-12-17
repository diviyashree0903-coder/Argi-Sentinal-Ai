import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./types";

// Edge-safe helpers (used by proxy.ts and route handlers).
const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("JWT_SECRET must be set in production");
  return new TextEncoder().encode(s || "dev-only-insecure-secret-change-me-0123456789");
};

export const ACCESS_COOKIE = "as_access";
export const REFRESH_COOKIE = "as_refresh";
export const ACCESS_TTL_SEC = 15 * 60;

export interface AccessClaims {
  sub: string;
  role: Role;
  name: string;
  demo: boolean;
}

export async function signAccess(c: AccessClaims) {
  return new SignJWT({ role: c.role, name: c.name, demo: c.demo })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(c.sub)
    .setIssuedAt()
    .setIssuer("agrisentinel")
    .setExpirationTime(`${ACCESS_TTL_SEC}s`)
    .sign(secret());
}

export async function verifyAccess(token: string | undefined): Promise<AccessClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: "agrisentinel" });
    return { sub: String(payload.sub), role: payload.role as Role, name: String(payload.name), demo: Boolean(payload.demo) };
  } catch {
    return null;
  }
}
