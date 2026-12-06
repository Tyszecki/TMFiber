import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

/**
 * Per-request client acting as the signed-in user (RLS applies).
 * Reading cookies makes the caller dynamic – use inside <Suspense> or Server Actions.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  // Supabase Auth reads the clock (token expiry); keep that out of cookie-based runtime prefetches.
  await io();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // The session is refreshed in proxy.ts instead.
        }
      },
    },
  });
}
