/** EU-27 member states (ISO 3166-1 alpha-2). */
export const EU_COUNTRIES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
] as const;

/** NATO members outside the EU (owner decision 2026-12-06: also sold to). */
export const NATO_NON_EU_COUNTRIES = ["AL", "CA", "IS", "ME", "MK", "NO", "TR", "GB", "US"] as const;

/** Default shipping countries; the live list comes from settings.allowed_countries. */
export const DEFAULT_ALLOWED_COUNTRIES = [...EU_COUNTRIES, "UA", ...NATO_NON_EU_COUNTRIES] as const;

/** Permanently blocked destinations, regardless of settings. */
export const BLOCKED_COUNTRIES = ["RU", "BY"] as const;

export function isEuCountry(code: string): boolean {
  return (EU_COUNTRIES as readonly string[]).includes(code.toUpperCase());
}

export function isBlockedCountry(code: string): boolean {
  return (BLOCKED_COUNTRIES as readonly string[]).includes(code.toUpperCase());
}

/** Countries the shop ships to: settings list minus the hard-blocked ones. */
export function shippableCountries(allowed: readonly string[]): string[] {
  return [...new Set(allowed.map((c) => c.toUpperCase()))].filter((c) => /^[A-Z]{2}$/.test(c) && !isBlockedCountry(c));
}

/** VAT number prefix used by VIES (Greece is "EL", not "GR"). */
export function vatPrefixForCountry(code: string): string {
  const upper = code.toUpperCase();
  return upper === "GR" ? "EL" : upper;
}
