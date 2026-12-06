import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured, warnSupabaseMissing } from "./env";

/**
 * Anonymous client without a user session – for public, cacheable reads
 * (catalog, public settings) inside "use cache" functions. RLS applies as `anon`.
 * Returns null when Supabase is not configured.
 */
export function createPublicClient() {
  if (!isSupabaseConfigured()) {
    warnSupabaseMissing();
    return null;
  }
  return createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
