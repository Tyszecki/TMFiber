import { getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/brand";

export type Href = Parameters<typeof getPathname>[0]["href"];

/** Absolute public URL of a route in a given language. */
export const absoluteUrl = (locale: AppLocale, href: Href) => SITE_URL + getPathname({ locale, href });
