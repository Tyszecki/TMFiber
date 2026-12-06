import { createServerClient } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

/**
 * 1. Locale routing (next-intl): prefixes, localized paths, first-visit language detection.
 * 2. Supabase session refresh: only when an auth cookie is present, so guests pay nothing.
 */
export default async function proxy(request: NextRequest) {
  const response = handleI18nRouting(request);
  if (response.headers.get("location")) return response;

  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!hasSession || !url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  // Validates the JWT and refreshes an expired session (writes new cookies to the response).
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Skip API routes, Next.js internals, Vercel internals and files with an extension.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
