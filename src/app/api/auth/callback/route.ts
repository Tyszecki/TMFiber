import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Only same-site paths with a known locale prefix are allowed as redirect targets. */
function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return `/${routing.defaultLocale}`;
  const locale = next.split("/")[1];
  return (routing.locales as readonly string[]).includes(locale) ? next : `/${routing.defaultLocale}`;
}

/**
 * Landing point for e-mail links (sign-up confirmation, magic link, password recovery).
 * Supports the PKCE `code` flow and `token_hash` links.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  const supabase = await createSupabaseServerClient();

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  if (ok) {
    await supabase.rpc("claim_guest_orders");
    return NextResponse.redirect(new URL(next, url.origin));
  }
  const locale = next.split("/")[1];
  return NextResponse.redirect(new URL(`/${locale}?auth_error=1`, url.origin));
}
