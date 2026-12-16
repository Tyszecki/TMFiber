import "server-only";
import { readRates, type ExchangeRates } from "@/lib/pricing/margin";
import { createAdminClient } from "@/lib/supabase/admin";

/** Exchange rates and purchase costs per product (service role only – never sent to the shop). */
export async function loadMarginData(): Promise<{ rates: ExchangeRates; costs: Map<string, { purchase_usd: number | null; extra_cost_pln: number }> }> {
  const db = createAdminClient();
  const [{ data: rateRow }, { data: costs }] = await Promise.all([
    db.from("settings").select("value").eq("key", "exchange_rates").maybeSingle(),
    db.from("product_costs").select("product_id, purchase_usd, extra_cost_pln"),
  ]);
  return {
    rates: readRates(rateRow?.value),
    costs: new Map((costs ?? []).map((c) => [c.product_id, { purchase_usd: c.purchase_usd, extra_cost_pln: c.extra_cost_pln }])),
  };
}

/** Base net price (1 piece, all countries) in the given currency. */
export function basePrice(prices: { currency: string; country: string | null; min_qty: number; unit_net: number }[], currency: "PLN" | "EUR") {
  return prices.find((p) => p.currency === currency && p.country == null && p.min_qty === 1)?.unit_net ?? null;
}
