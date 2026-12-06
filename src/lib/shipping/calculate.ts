import type { Currency } from "@/lib/pricing/money";
import type { ShippingSettings } from "@/lib/settings/schema";

export type ShippingQuote =
  | { status: "ok"; zone: string; net: number; free: boolean }
  | { status: "not_configured"; zone: string | null }
  | { status: "too_heavy"; zone: string }
  | { status: "no_zone" };

export function zoneForCountry(settings: ShippingSettings, country: string): string | null {
  const upper = country.toUpperCase();
  for (const [zone, countries] of Object.entries(settings.zones)) {
    if (countries.map((c) => c.toUpperCase()).includes(upper)) return zone;
  }
  return null;
}

/**
 * Weight-based shipping cost (net, minor units) for a destination.
 * Picks the first weight bracket whose max_weight_kg >= total weight; free above the
 * configured net threshold of the goods.
 */
export function quoteShipping(
  settings: ShippingSettings | null,
  country: string,
  totalWeightKg: number,
  goodsNet: number,
  currency: Currency,
): ShippingQuote {
  if (!settings) return { status: "not_configured", zone: null };
  const zone = zoneForCountry(settings, country);
  if (!zone) return { status: "no_zone" };

  const brackets = settings.rates?.[zone];
  if (!brackets?.length) return { status: "not_configured", zone };

  const threshold = settings.free_shipping_threshold_net?.[currency];
  if (threshold != null && goodsNet >= threshold) return { status: "ok", zone, net: 0, free: true };

  const sorted = [...brackets].sort((a, b) => a.max_weight_kg - b.max_weight_kg);
  const bracket = sorted.find((b) => totalWeightKg <= b.max_weight_kg);
  if (!bracket) return { status: "too_heavy", zone };
  const net = bracket.net[currency];
  if (net == null) return { status: "not_configured", zone };
  return { status: "ok", zone, net, free: false };
}
