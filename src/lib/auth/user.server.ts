import "server-only";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type CurrentUser = {
  id: string;
  email: string;
  emailConfirmed: boolean;
  profile: Tables<"profiles"> | null;
};

/**
 * Current user (validated with Supabase Auth) or null. Reads cookies → call inside <Suspense>
 * or in Server Actions / Route Handlers.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!isSupabaseConfigured()) {
    // Without Supabase settings (e.g. a preview deployment) there is no session: render as a guest.
    // Still read cookies so callers stay request-time (dynamic) exactly as with a configured database.
    await cookies();
    return null;
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    emailConfirmed: Boolean(data.user.email_confirmed_at),
    profile,
  };
}

export async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.profile?.role === "admin";
}
