import type { MetadataRoute } from "next";
import { routing, type AppLocale } from "@/i18n/routing";
import { absoluteUrl } from "./urls";

/** Public, indexable pages (no account, cart, checkout or admin). */
export const SITEMAP_PAGES = [
  "/", "/shop", "/spool-guide", "/wholesale", "/shipping-and-payment", "/returns-and-complaints", "/faq",
  "/about", "/contact", "/documents", "/terms", "/privacy", "/cookies", "/withdrawal",
] as const;

type ProductSlugs = Partial<Record<AppLocale, string>>;

function entry(urlFor: (l: AppLocale) => string, priority: number): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, urlFor(l)]));
  languages["x-default"] = urlFor(routing.defaultLocale);
  // One <url> per language, each listing all alternates (Google's recommended form).
  return routing.locales.map((l) => ({ url: urlFor(l), alternates: { languages }, priority }));
}

/** Builds the sitemap from static pages and per-locale product slugs (pure; unit-tested). */
export function buildSitemap(products: ProductSlugs[]): MetadataRoute.Sitemap {
  const pages = SITEMAP_PAGES.flatMap((href) => entry((l) => absoluteUrl(l, href), href === "/" ? 1 : href === "/shop" ? 0.9 : 0.5));
  const items = products.flatMap((slugs) => {
    const locales = routing.locales.filter((l) => slugs[l]);
    if (!locales.length) return [];
    const languages = Object.fromEntries(
      locales.map((l) => [l, absoluteUrl(l, { pathname: "/product/[slug]", params: { slug: slugs[l]! } })]),
    );
    languages["x-default"] = languages[routing.defaultLocale] ?? languages[locales[0]];
    return locales.map((l) => ({ url: languages[l], alternates: { languages }, priority: 0.8 }));
  });
  return [...pages, ...items];
}
