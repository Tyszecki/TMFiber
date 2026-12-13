import { isBlockedCountry } from "@/lib/countries";
import { currencyForCountry, type Currency } from "./money";
import { sortTiers, type PriceTier } from "./tiers";

/** One stored price row: `country` null is the base price for the currency, otherwise a price for one delivery country. */
export type CountryPriceRow = {
  currency: Currency;
  country: string | null;
  min_qty: number;
  unit_net: number;
  compare_at_net: number | null;
};

const toTier = (r: CountryPriceRow): PriceTier => ({ minQty: r.min_qty, unitNet: r.unit_net, compareAtNet: r.compare_at_net });

/** Base price tiers for a currency (shown on the site before the delivery country is known). */
export function baseTiers(rows: CountryPriceRow[], currency: Currency): PriceTier[] {
  return sortTiers(rows.filter((r) => r.currency === currency && r.country == null).map(toTier));
}

/**
 * Tiers that apply to an order in `currency` delivered to `country`.
 * If the product has any price for that country, only those tiers apply (the country price list
 * replaces the base list as a whole); otherwise the base tiers apply.
 */
export function tiersFor(rows: CountryPriceRow[], currency: Currency, country: string | null): PriceTier[] {
  const code = country?.toUpperCase() ?? null;
  if (code) {
    const own = rows.filter((r) => r.currency === currency && r.country === code);
    if (own.length) return sortTiers(own.map(toTier));
  }
  return baseTiers(rows, currency);
}

export type PriceRowProblem = "country_invalid" | "country_blocked" | "currency_mismatch" | "duplicate_tier" | "missing_base";

/**
 * Validates the admin's price list for one product. A country price must use the currency that
 * orders to that country are paid in (PL → PLN, other countries → EUR); otherwise it would never apply.
 */
export function validatePriceRows(rows: CountryPriceRow[]): PriceRowProblem | null {
  const keys = new Set<string>();
  for (const r of rows) {
    if (r.country != null) {
      if (!/^[A-Z]{2}$/.test(r.country)) return "country_invalid";
      if (isBlockedCountry(r.country)) return "country_blocked";
      if (currencyForCountry(r.country) !== r.currency) return "currency_mismatch";
    }
    const key = `${r.currency}:${r.country ?? ""}:${r.min_qty}`;
    if (keys.has(key)) return "duplicate_tier";
    keys.add(key);
  }
  // Country prices only, with no base price, would leave the site and all other countries without a price.
  const hasCountry = rows.some((r) => r.country != null);
  if (hasCountry && !rows.some((r) => r.country == null)) return "missing_base";
  return null;
}
