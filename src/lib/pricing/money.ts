import type { AppLocale } from "@/i18n/routing";

export type Currency = "PLN" | "EUR";

/** Display currency before the customer gives an address: Polish → PLN, other languages → EUR. */
export function defaultCurrencyForLocale(locale: AppLocale): Currency {
  return locale === "pl" ? "PLN" : "EUR";
}

/** Currency of an order: PLN for delivery to Poland, EUR everywhere else (also Ukraine). */
export function currencyForCountry(countryCode: string): Currency {
  return countryCode.toUpperCase() === "PL" ? "PLN" : "EUR";
}

/**
 * VAT amount for a net amount in minor units, rounded half up (per line).
 * `ratePercent` may have decimals (e.g. 25.5).
 */
export function vatFromNet(net: number, ratePercent: number): number {
  if (!Number.isInteger(net)) throw new Error("net must be an integer amount in minor units");
  if (ratePercent < 0) throw new Error("VAT rate cannot be negative");
  const basisPoints = Math.round(ratePercent * 100); // 23% -> 2300, 25.5% -> 2550
  const scaled = net * basisPoints; // exact for realistic amounts (< 2^53)
  const sign = scaled < 0 ? -1 : 1;
  return sign * Math.floor((Math.abs(scaled) + 5000) / 10000);
}

export function grossFromNet(net: number, ratePercent: number): number {
  return net + vatFromNet(net, ratePercent);
}

/** Minor units → major units for Intl formatting (e.g. 12345 → 123.45). */
export function toMajor(minor: number): number {
  return minor / 100;
}
