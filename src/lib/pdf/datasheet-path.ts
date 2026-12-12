import type { AppLocale } from "@/i18n/routing";

/** URL of the generated product datasheet (PDF), e.g. /api/datasheet/pl/SP-30K. */
export function datasheetPath(locale: AppLocale, sku: string) {
  return `/api/datasheet/${locale}/${encodeURIComponent(sku)}`;
}
