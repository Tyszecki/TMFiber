import type { AppLocale } from "@/i18n/routing";

/**
 * Language used for generated PDFs and share images. The bundled IBM Plex fonts have no
 * CJK glyphs, so Chinese falls back to English instead of rendering empty boxes.
 */
export function pdfLocale(locale: AppLocale): AppLocale {
  return locale === "zh" ? "en" : locale;
}
