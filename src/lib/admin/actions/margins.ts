"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { assertAdmin, audit } from "@/lib/admin/guard.server";
import { CATALOG_CACHE_TAG } from "@/lib/catalog/queries";
import { parseMajor, parseRate, type ExchangeRates } from "@/lib/pricing/margin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import type { ActionState } from "./orders";

const s = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
};

async function storeRates(adminId: string, rates: ExchangeRates): Promise<ActionState> {
  const { error } = await createAdminClient()
    .from("settings")
    .upsert(
      { key: "exchange_rates", value: rates as unknown as Json, is_public: false, updated_by: adminId },
      { onConflict: "key" },
    );
  if (error) return { status: "error", message: error.message };
  await audit(adminId, "exchange_rates_saved", "setting", "exchange_rates", rates as unknown as Json);
  revalidatePath("/[locale]/admin/prices", "page");
  return { status: "ok" };
}

/** Exchange rates typed in by the admin. */
export async function saveExchangeRatesAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const usd = parseRate(s(form, "usd_pln"));
  const eur = parseRate(s(form, "eur_pln"));
  if (!usd || !eur) return { status: "error", message: "invalid_rate" };
  return storeRates(admin.id, { USD_PLN: usd, EUR_PLN: eur, date: new Date().toISOString().slice(0, 10), source: "manual" });
}

const nbpSchema = z.object({ rates: z.array(z.object({ effectiveDate: z.string(), mid: z.number().positive() })).min(1) });

async function nbpMid(code: "usd" | "eur") {
  const res = await fetch(`https://api.nbp.pl/api/exchangerates/rates/a/${code}/?format=json`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`NBP ${res.status}`);
  return nbpSchema.parse(await res.json()).rates[0];
}

/** Current average rates from NBP table A (USD and EUR). */
export async function fetchNbpRatesAction(_prev: ActionState, _form: FormData): Promise<ActionState> { // eslint-disable-line @typescript-eslint/no-unused-vars
  const admin = await assertAdmin();
  try {
    const [usd, eur] = await Promise.all([nbpMid("usd"), nbpMid("eur")]);
    return storeRates(admin.id, { USD_PLN: usd.mid, EUR_PLN: eur.mid, date: usd.effectiveDate, source: "NBP" });
  } catch {
    return { status: "error", message: "nbp_unavailable" };
  }
}

const money = z.number().int().min(0).max(100_000_000);

/**
 * Saves the purchase cost of one product and, when given, its base sale prices
 * (PLN and EUR, 1 piece, all countries). Country prices and quantity tiers are left as they are.
 */
export async function saveMarginAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({
      product_id: z.uuid(),
      purchase_usd: money.nullable(),
      extra_cost_pln: money,
      sale_pln: money.nullable(),
      sale_eur: money.nullable(),
    })
    .safeParse({
      product_id: s(form, "product_id"),
      purchase_usd: parseMajor(s(form, "purchase_usd")),
      extra_cost_pln: parseMajor(s(form, "extra_cost_pln")) ?? 0,
      sale_pln: parseMajor(s(form, "sale_pln")),
      sale_eur: form.get("set_eur") === "on" ? parseMajor(s(form, "sale_eur")) : null,
    });
  if (!parsed.success) return { status: "error", message: "invalid_prices" };
  const { product_id, purchase_usd, extra_cost_pln, sale_pln, sale_eur } = parsed.data;
  const db = createAdminClient();

  const { error: costError } = await db
    .from("product_costs")
    .upsert({ product_id, purchase_usd, extra_cost_pln }, { onConflict: "product_id" });
  if (costError) return { status: "error", message: costError.message };

  const prices = [
    ...(sale_pln != null && sale_pln > 0 ? [{ currency: "PLN" as const, unit_net: sale_pln }] : []),
    ...(sale_eur != null && sale_eur > 0 ? [{ currency: "EUR" as const, unit_net: sale_eur }] : []),
  ];
  for (const p of prices) {
    // Upsert by hand: the unique key uses NULLS NOT DISTINCT on country, which PostgREST upsert cannot target reliably.
    const { data: existing } = await db
      .from("product_prices")
      .select("id")
      .eq("product_id", product_id)
      .eq("currency", p.currency)
      .is("country", null)
      .eq("min_qty", 1)
      .maybeSingle();
    const { error } = existing
      ? await db.from("product_prices").update({ unit_net: p.unit_net }).eq("id", existing.id)
      : await db.from("product_prices").insert({ product_id, currency: p.currency, country: null, min_qty: 1, unit_net: p.unit_net });
    if (error) return { status: "error", message: error.message };
  }

  // Purchase prices stay out of the audit log details on purpose (only what changed).
  await audit(admin.id, "product_margin_saved", "product", product_id, { prices: prices.map((p) => p.currency) });
  if (prices.length) updateTag(CATALOG_CACHE_TAG);
  revalidatePath("/[locale]/admin/prices", "page");
  revalidatePath(`/[locale]/admin/products/${product_id}`, "page");
  return { status: "ok" };
}
