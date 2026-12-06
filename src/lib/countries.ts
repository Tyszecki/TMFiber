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
