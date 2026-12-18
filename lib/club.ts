import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

// Club trial codes: 8 characters without look-alikes (no 0/O, 1/I/L), easy to read off a poster.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newClubCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
export const isClubCode = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z2-9]{8}$/.test(v);

export const CLUB_COOKIE = "kt_club";

/** End of the member's club trial if one is running now, else null. Works with the member's own client (RLS). */
export async function activeClubTrial(supabase: SupabaseClient, userId: string): Promise<string | null> {
  const { data } = await supabase
    .from("club_members")
    .select("trial_ends_at")
    .eq("user_id", userId)
    .gt("trial_ends_at", new Date().toISOString())
    .order("trial_ends_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.trial_ends_at ?? null;
}
