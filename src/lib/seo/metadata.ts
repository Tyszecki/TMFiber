import "server-only";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { BRAND_NAME } from "@/lib/brand";
import { absoluteUrl, type Href } from "./urls";

export { absoluteUrl };

export const OG_LOCALES: Record<AppLocale, string> = {
  pl: "pl_PL", en: "en_GB", uk: "uk_UA", de: "de_DE", fr: "fr_FR",
  it: "it_IT", sv: "sv_SE", da: "da_DK", nb: "nb_NO", fi: "fi_FI", zh: "zh_CN",
};

/** Canonical URL plus hreflang alternates (all locales and x-default = Polish). */
export function localizedAlternates(locale: AppLocale, hrefFor: (l: AppLocale) => Href | null) {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) {
    const href = hrefFor(l);
    if (href) languages[l] = absoluteUrl(l, href);
  }
  const xDefault = languages[routing.defaultLocale] ?? Object.values(languages)[0];
  if (xDefault) languages["x-default"] = xDefault;
  const self = hrefFor(locale);
  return { canonical: self ? absoluteUrl(locale, self) : undefined, languages };
}

/** Standard page metadata: title, description, canonical, hreflang and Open Graph per language. */
export async function pageMetadata(opts: { title?: string; description?: string; href: Href; noindex?: boolean }): Promise<Metadata> {
  const locale = (await getLocale()) as AppLocale;
  const t = await getTranslations("Metadata");
  const description = opts.description ?? t("description");
  const alternates = localizedAlternates(locale, () => opts.href);
  return {
    ...(opts.title ? { title: opts.title } : {}),
    description,
    alternates,
    openGraph: {
      type: "website",
      siteName: BRAND_NAME,
      title: opts.title ? `${opts.title} | ${BRAND_NAME}` : `${BRAND_NAME} – ${t("title")}`,
      description,
      url: alternates.canonical,
      locale: OG_LOCALES[locale],
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => OG_LOCALES[l]),
    },
    ...(opts.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
