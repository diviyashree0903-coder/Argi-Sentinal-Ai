import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { currentUser } from "./auth";
import { db } from "./db";
import type { Farm, Role, User } from "./types";

export function ok<T>(data: T, init?: number | ResponseInit) {
  return NextResponse.json({ ok: true, data }, typeof init === "number" ? { status: init } : init);
}

/** Standardized error envelope: { ok: false, error: { code, message, details? } } */
export function fail(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ ok: false, error: { code, message, details } }, { status });
}

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

export async function body<T>(req: NextRequest | Request, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new HttpError(400, "invalid_json", "Request body must be valid JSON");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new HttpError(422, "validation_error", "Some fields are invalid", parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  return parsed.data;
}

export function ipOf(req: NextRequest | Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (req: NextRequest, ctx: { user: User; params: Record<string, string> }) => Promise<Response>;

/** Wrap a handler with authentication, optional role check and error handling. */
export function route(handler: Handler, opts: { roles?: Role[] } = {}) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      const user = await currentUser();
      if (!user) return fail(401, "unauthorized", "Sign in required");
      if (opts.roles && !opts.roles.includes(user.role)) return fail(403, "forbidden", "Your role cannot perform this action");
      const params = ctx?.params ? await ctx.params : {};
      return await handler(req, { user, params });
    } catch (e) {
      return handleError(e);
    }
  };
}

export function publicRoute(handler: (req: NextRequest, params: Record<string, string>) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      return await handler(req, ctx?.params ? await ctx.params : {});
    } catch (e) {
      return handleError(e);
    }
  };
}

export function handleError(e: unknown) {
  if (e instanceof HttpError) return fail(e.status, e.code, e.message, e.details);
  if (e instanceof ZodError) return fail(422, "validation_error", "Some fields are invalid", e.issues);
  console.error(e);
  return fail(500, "internal_error", "Something went wrong");
}

/** Farm-level resource authorization. Farmers/managers see their own farms; experts and admins see all non-demo farms plus demo farms when they are demo users. */
export function canAccessFarm(user: User, farm: Farm, write = false) {
  if (farm.demo !== user.demo && user.role !== "admin") return false;
  if (user.role === "admin") return farm.demo === user.demo || !write;
  if (farm.ownerId === user.id) return true;
  if (user.role === "manager" && farm.demo && user.demo) return true;
  if (user.role === "expert") return !write;
  return false;
}

export function farmFor(user: User, farmId: string, write = false): Farm {
  const farm = db().farms.find((f) => f.id === farmId);
  if (!farm) throw new HttpError(404, "not_found", "Farm not found");
  if (!canAccessFarm(user, farm, write)) throw new HttpError(403, "forbidden", "You do not have access to this farm");
  return farm;
}

export function farmsFor(user: User): Farm[] {
  return db().farms.filter((f) => canAccessFarm(user, f));
}
