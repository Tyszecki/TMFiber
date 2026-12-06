import type { PublicSettings } from "@/lib/settings/schema";

export type GoLiveCheck =
  | "database"
  | "legal_docs_approved"
  | "company_details"
  | "shipping_rates"
  | "active_product_with_price"
  | "stripe_live_keys"
  | "bank_accounts";

export type GoLiveInput = {
  settings: PublicSettings;
  /** Private settings: bank accounts for proforma invoices. */
  bankAccountsConfigured: boolean;
  activeProductsWithPrice: number;
  stripeLive: boolean;
};

/** Conditions that must be met before the production shop accepts orders (section 7). */
export function missingGoLiveConditions(input: GoLiveInput): GoLiveCheck[] {
  const missing: GoLiveCheck[] = [];
  const { settings } = input;
  if (!settings.legal.docs_approved) missing.push("legal_docs_approved");
  const c = settings.company;
  if (!c.legal_name || !c.address || !c.vat_id || !c.email) missing.push("company_details");
  const rates = settings.shipping?.rates;
  if (!rates || settings.shipping?.is_test_data || Object.values(rates).every((r) => !r?.length)) {
    missing.push("shipping_rates");
  }
  if (input.activeProductsWithPrice < 1) missing.push("active_product_with_price");
  if (!input.stripeLive) missing.push("stripe_live_keys");
  if (!input.bankAccountsConfigured) missing.push("bank_accounts");
  return missing;
}

/**
 * Checkout is open only when sales are switched on in the settings and – in the production shop –
 * every go-live condition is met (pure; unit-tested).
 */
export function isCheckoutOpen(input: { salesEnabled: boolean; production: boolean; missing: readonly GoLiveCheck[] }) {
  if (!input.salesEnabled) return false;
  return !input.production || input.missing.length === 0;
}

/** The guard only blocks the real production deployment (Vercel production or SHOP_ENV=production). */
export function isProductionShop(env: Record<string, string | undefined> = process.env) {
  return env.VERCEL_ENV === "production" || env.SHOP_ENV === "production";
}
