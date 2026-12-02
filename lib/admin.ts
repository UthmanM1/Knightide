import type { User } from "@supabase/supabase-js";

// Knightide staff. Either the "admin" role in the account's app_metadata (set with the Supabase
// admin API, which members can't change) or an email listed in ADMIN_EMAILS (comma separated).
export function isAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  const roles = (user.app_metadata?.roles ?? []) as unknown;
  if (Array.isArray(roles) && roles.includes("admin")) return true;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return !!user.email && list.includes(user.email.toLowerCase());
}
