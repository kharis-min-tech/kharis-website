import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const PLACEHOLDER_URL = "https://placeholder.supabase.co";
const PLACEHOLDER_KEY = "placeholder-key";

/** Project URL from Supabase Settings → API Keys. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || PLACEHOLDER_URL;
/**
 * Browser client key: `sb_publishable_...` (replaces legacy `anon`).
 * Never use `sb_secret_...` / `service_role` here; those belong on the Kharis API.
 */
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || PLACEHOLDER_KEY;
export const MEDIA_BUCKET = "content";

export function isSupabaseConfigured() {
  return SUPABASE_URL !== PLACEHOLDER_URL && SUPABASE_PUBLISHABLE_KEY !== PLACEHOLDER_KEY;
}

let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}

/**
 * Signs out of this browser only.
 *
 * supabase-js defaults `signOut()` to `scope: "global"`, which revokes every
 * refresh token the account holds. Signing out of the studio on a phone would
 * take the laptop down with it. Studio accounts are expected to be signed in
 * on more than one device at a time, so the device in front of you is the only
 * one a sign out button should touch.
 */
export async function signOutHere() {
  await getSupabase().auth.signOut({ scope: "local" });
}
