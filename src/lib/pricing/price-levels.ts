/**
 * Suggested country prices for the admin panel (a hint only – nothing is applied automatically).
 *
 * Price level index of household consumption, EU-27 = 100, 2024 (Eurostat prc_ppp_ind; PL, DK, IE, LU, RO, BG
 * checked against the 2024 release, the rest approximate). UA, US and CA are not in the Eurostat table:
 * rough estimates from World Bank/OECD comparisons. Values are rounded and only meant to steer pricing.
 */
export const PRICE_LEVEL_INDEX: Readonly<Record<string, number>> = {
  AT: 114, BE: 111, BG: 60, HR: 76, CY: 92, CZ: 89, DK: 143, EE: 98, FI: 125, FR: 108, DE: 109, GR: 85,
  HU: 74, IE: 138, IT: 102, LV: 89, LT: 85, LU: 133, MT: 92, NL: 117, PL: 72, PT: 89, RO: 64, SK: 89,
  SI: 91, ES: 92, SE: 118,
  UA: 45,
  AL: 66, CA: 115, IS: 157, ME: 62, MK: 52, NO: 140, TR: 41, GB: 118, US: 125,
};

/** Base prices are set for the Polish market (EUR base = PLN converted), so suggestions are relative to Poland. */
const REFERENCE = "PL";
/**
 * Fibre spools are traded internationally, so prices follow local purchasing power only partly:
 * square root of the price-level ratio, kept within −15 % … +30 % of the base price.
 */
const ELASTICITY = 0.5;
const MIN_FACTOR = 0.85;
const MAX_FACTOR = 1.3;

/** Multiplier for the base price in `country`, or null when there is no data. */
export function suggestedFactor(country: string): number | null {
  const level = PRICE_LEVEL_INDEX[country.toUpperCase()];
  const ref = PRICE_LEVEL_INDEX[REFERENCE];
  if (!level || !ref) return null;
  const factor = Math.pow(level / ref, ELASTICITY);
  return Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, factor));
}

/** Suggested net price in minor units, rounded to whole currency units (e.g. 389.00). */
export function suggestedPrice(baseNetMinor: number, country: string): number | null {
  const factor = suggestedFactor(country);
  if (factor == null || !Number.isFinite(baseNetMinor) || baseNetMinor <= 0) return null;
  return Math.round((baseNetMinor * factor) / 100) * 100;
}
