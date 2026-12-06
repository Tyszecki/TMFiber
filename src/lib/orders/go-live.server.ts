import "server-only";
import { isCheckoutOpen, isProductionShop, missingGoLiveConditions, type GoLiveCheck } from "@/lib/go-live";
import { isStripeLiveMode } from "@/lib/stripe";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { loadAllSettings } from "./settings.server";

/** Missing go-live conditions (always computed; used by the admin dashboard). */
export async function goLiveStatus(): Promise<GoLiveCheck[]> {
  const { public: settings, private: privateSettings } = await loadAllSettings();
  if (!isAdminConfigured()) {
    // No database (e.g. build without secrets): the shop is not ready.
    const rest = missingGoLiveConditions({ settings, bankAccountsConfigured: false, activeProductsWithPrice: 0, stripeLive: isStripeLiveMode() });
    return ["database", ...rest];
  }
  const { count } = await createAdminClient()
    .from("products")
    .select("id, product_prices!inner(id)", { count: "exact", head: true })
    .eq("status", "active");
  return missingGoLiveConditions({
    settings,
    bankAccountsConfigured: Boolean(privateSettings.bankAccounts.PLN && privateSettings.bankAccounts.EUR),
    activeProductsWithPrice: count ?? 0,
    stripeLive: isStripeLiveMode(),
  });
}

/** True when checkout must be disabled ("Sklep wkrótce przyjmie zamówienia"). Reads settings uncached. */
export async function isCheckoutBlocked(): Promise<boolean> {
  const { public: settings } = await loadAllSettings();
  if (!settings.salesEnabled) return true;
  const production = isProductionShop();
  return !isCheckoutOpen({ salesEnabled: true, production, missing: production ? await goLiveStatus() : [] });
}
