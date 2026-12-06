import "server-only";
import { isProductionShop, missingGoLiveConditions, type GoLiveCheck } from "@/lib/go-live";
import { isStripeLiveMode } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadAllSettings } from "./settings.server";

/** Missing go-live conditions (always computed; used by the admin dashboard). */
export async function goLiveStatus(): Promise<GoLiveCheck[]> {
  const { public: settings, private: privateSettings } = await loadAllSettings();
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

/** True when checkout must be disabled ("Sklep wkrótce przyjmie zamówienia"). */
export async function isCheckoutBlocked(): Promise<boolean> {
  if (!isProductionShop()) return false;
  return (await goLiveStatus()).length > 0;
}
