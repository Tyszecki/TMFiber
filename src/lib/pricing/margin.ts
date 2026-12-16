/**
 * Purchase cost and margin maths for the admin "prices and margins" tool (pure, unit-tested).
 * All amounts are integer minor units: US cents for the supplier price, grosze / euro cents for the rest.
 * Margin is always calculated on NET sale prices (VAT is not the seller's money).
 */

export type ExchangeRates = {
  /** PLN per 1 USD, e.g. 3.65 */
  USD_PLN: number | null;
  /** PLN per 1 EUR, e.g. 4.22 */
  EUR_PLN: number | null;
  /** Date of the rate (YYYY-MM-DD) */
  date: string | null;
  source: string | null;
};

export const EMPTY_RATES: ExchangeRates = { USD_PLN: null, EUR_PLN: null, date: null, source: null };

const validRate = (r: number | null | undefined): r is number => typeof r === "number" && Number.isFinite(r) && r > 0;

/** Unit cost in grosze: supplier price (USD cents) converted at `usdPln`, plus extra costs (grosze). */
export function unitCostPln(purchaseUsdCents: number | null, usdPln: number | null, extraPln = 0): number | null {
  if (purchaseUsdCents == null || !validRate(usdPln)) return null;
  return Math.round(purchaseUsdCents * usdPln) + Math.max(0, extraPln);
}

/** Net margin of a sale. `percentOfPrice` = margin / sale price, `markupPercent` = margin / cost. */
export function marginOf(saleNet: number, cost: number) {
  const amount = saleNet - cost;
  return {
    amount,
    percentOfPrice: saleNet > 0 ? (amount / saleNet) * 100 : null,
    markupPercent: cost > 0 ? (amount / cost) * 100 : null,
  };
}

/** Net sale price for a markup on cost, rounded to whole currency units. */
export function saleForMarkup(cost: number, markupPercent: number): number {
  return Math.max(0, Math.round((cost * (1 + markupPercent / 100)) / 100) * 100);
}

/** EUR net price (cents) from a PLN net price (grosze), rounded to whole euros. */
export function eurFromPln(plnNet: number, eurPln: number | null): number | null {
  if (!validRate(eurPln)) return null;
  return Math.round(plnNet / eurPln / 100) * 100;
}

/** Default top of the sale price slider: 10 000 zł (in grosze). */
export const SLIDER_MAX_DEFAULT = 1_000_000;

/**
 * Fixed slider range for the sale price: 0 … 10 000 zł, or up to the next full 1000 zł when the
 * current price is already higher. Computed once per product so the scale does not move while dragging.
 */
export function sliderRange(current: number | null): { min: number; max: number } {
  const max = current != null && current > SLIDER_MAX_DEFAULT ? Math.ceil(current / 100_000) * 100_000 : SLIDER_MAX_DEFAULT;
  return { min: 0, max };
}

/** Parses "12,34" / "12.34" → 1234 minor units; empty → null; invalid → NaN. */
export function parseMajor(v: string): number | null {
  const t = v.trim().replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  if (!/^\d+(\.\d{0,2})?$/.test(t)) return Number.NaN;
  return Math.round(Number(t) * 100);
}

/** Parses an exchange rate such as "3,6512" → 3.6512; empty or invalid → null. */
export function parseRate(v: string): number | null {
  const n = Number(v.trim().replace(",", "."));
  return v.trim() !== "" && Number.isFinite(n) && n > 0 && n < 100 ? n : null;
}

/** Reads the `exchange_rates` setting value defensively. */
export function readRates(value: unknown): ExchangeRates {
  const v = (value ?? {}) as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === "number" && x > 0 ? x : null);
  const str = (x: unknown) => (typeof x === "string" && x ? x : null);
  return { USD_PLN: num(v.USD_PLN), EUR_PLN: num(v.EUR_PLN), date: str(v.date), source: str(v.source) };
}
