import "server-only";
import type { AppLocale } from "@/i18n/routing";
import { pickTranslation } from "@/lib/catalog/localize";
import type { Currency } from "@/lib/pricing/money";
import { tiersFor } from "@/lib/pricing/country-prices";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PricedProduct } from "./calculate";

/** Fresh (uncached) product data for pricing an order. Only active products are returned. */
export async function loadPricedProducts(
  ids: string[],
  currency: Currency,
  locale: AppLocale,
  /** Delivery country; a country price (if the product has one) replaces the base price. */
  country: string | null = null,
): Promise<Map<string, PricedProduct>> {
  const unique = [...new Set(ids)].filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!unique.length) return new Map();
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `id, sku, weight_kg, stock_qty, allow_preorder, lead_time_override_min_days, lead_time_override_max_days,
       product_translations ( locale, name ),
       product_prices ( currency, country, min_qty, unit_net, compare_at_net )`,
    )
    .in("id", unique)
    .eq("status", "active");
  if (error) throw new Error(`Failed to load products: ${error.message}`);

  return new Map(
    data.map((p) => {
      const tr = pickTranslation(p.product_translations, locale);
      const product: PricedProduct = {
        id: p.id,
        sku: p.sku,
        name: tr?.name ?? p.sku,
        weightKg: p.weight_kg,
        stockQty: p.stock_qty,
        allowPreorder: p.allow_preorder,
        leadTimeOverride:
          p.lead_time_override_min_days != null && p.lead_time_override_max_days != null
            ? { min: p.lead_time_override_min_days, max: p.lead_time_override_max_days }
            : null,
        tiers: tiersFor(p.product_prices, currency, country),
      };
      return [p.id, product];
    }),
  );
}
