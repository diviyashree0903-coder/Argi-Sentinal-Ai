import { farmFor, ok, route } from "@/lib/api";
import { sustainability } from "@/lib/sustainability";

export const GET = route(async (req, { user }) => {
  const farm = farmFor(user, req.nextUrl.searchParams.get("farmId") ?? "");
  return ok(sustainability(farm.id));
});
