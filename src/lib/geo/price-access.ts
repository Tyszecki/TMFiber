import { isBlockedCountry } from "@/lib/countries";

/**
 * Whether a visitor from `country` (ISO code from the hosting geo header) may see prices.
 * Only countries on the shop's list (the owner's whitelist = shipping countries) qualify;
 * Russia and Belarus never do. Without a country (no geo header) prices are shown only
 * outside the hosting platform (local development, tests), never in production.
 */
export function pricesAllowedIn(
  country: string | null | undefined,
  whitelist: readonly string[],
  opts: { requireCountry: boolean },
): boolean {
  const code = country?.trim().toUpperCase() || null;
  if (!code) return !opts.requireCountry;
  if (!/^[A-Z]{2}$/.test(code) || isBlockedCountry(code)) return false;
  return whitelist.some((c) => c.toUpperCase() === code);
}
