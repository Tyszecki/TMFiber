import type { AppLocale } from "@/i18n/routing";
import type { LocalizedText } from "./types";

/** Locale fallback chain for product content: requested → English → Polish. */
export function fallbackChain(locale: AppLocale): AppLocale[] {
  return [...new Set<AppLocale>([locale, "en", "pl"])];
}

export function pickTranslation<T extends { locale: string }>(rows: T[], locale: AppLocale): T | null {
  for (const l of fallbackChain(locale)) {
    const row = rows.find((r) => r.locale === l);
    if (row) return row;
  }
  return rows[0] ?? null;
}

export function localizedText(value: LocalizedText | string | null | undefined, locale: AppLocale): string | null {
  if (value == null) return null;
  if (typeof value === "string") return value;
  for (const l of fallbackChain(locale)) {
    if (value[l]) return value[l] ?? null;
  }
  return Object.values(value).find(Boolean) ?? null;
}

/**
 * For each document kind keep the best file for `locale`:
 * exact language → language-neutral (null) → English → Polish.
 */
export function pickDocuments<T extends { kind: string; locale: string | null }>(docs: T[], locale: AppLocale): T[] {
  const preference = [locale, null, "en", "pl"];
  const kinds = [...new Set(docs.map((d) => d.kind))];
  return kinds.flatMap((kind) => {
    const ofKind = docs.filter((d) => d.kind === kind);
    for (const pref of preference) {
      const hits = ofKind.filter((d) => d.locale === pref);
      if (hits.length) return hits;
    }
    return [];
  });
}
