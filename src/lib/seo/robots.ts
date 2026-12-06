import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/brand";

/** robots.txt rules; anything that is not the production shop is not indexed at all (pure; unit-tested). */
export function buildRobots(production: boolean): MetadataRoute.Robots {
  if (!production) return { rules: [{ userAgent: "*", disallow: "/" }] };
  const privatePaths = routing.locales.flatMap((locale) =>
    (["/account", "/cart", "/checkout"] as const).map((href) => getPathname({ locale, href })),
  );
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/*/admin", ...new Set(privatePaths)] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
