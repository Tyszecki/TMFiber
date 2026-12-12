import { describe, expect, it } from "vitest";
import { isProductionShop, missingGoLiveConditions } from "@/lib/go-live";
import { DEFAULT_PUBLIC_SETTINGS, type PublicSettings } from "@/lib/settings/schema";

const ready: PublicSettings = {
  ...DEFAULT_PUBLIC_SETTINGS,
  company: {
    brand_name: "TMFiber",
    legal_name: "TMFiber sp. z o.o.",
    address: { street: "Prosta 1", postal_code: "00-001", city: "Warszawa", country: "PL" },
    vat_id: "PL1234567890",
    email: "biuro@example.com",
    complaints_email: null,
    phones: [],
    whatsapp: null,
    telegram: null,
  },
  shipping: {
    zones: { PL: ["PL"] },
    rates: { PL: [{ max_weight_kg: 30, net: { PLN: 2000, EUR: 500 } }] },
    free_shipping_threshold_net: null,
    is_test_data: false,
  },
  legal: { docs_approved: true, terms_version: "1.0" },
};

describe("go-live guard", () => {
  it("passes when everything is configured", () => {
    expect(
      missingGoLiveConditions({ settings: ready, bankAccountsConfigured: true, activeProductsWithPrice: 3, stripeLive: true }),
    ).toEqual([]);
  });

  it("lists every missing condition for a fresh shop", () => {
    expect(
      missingGoLiveConditions({
        settings: DEFAULT_PUBLIC_SETTINGS,
        bankAccountsConfigured: false,
        activeProductsWithPrice: 0,
        stripeLive: false,
      }),
    ).toEqual([
      "legal_docs_approved",
      "company_details",
      "shipping_rates",
      "active_product_with_price",
      "stripe_live_keys",
      "bank_accounts",
    ]);
  });

  it("treats test shipping rates as missing", () => {
    expect(
      missingGoLiveConditions({
        settings: { ...ready, shipping: { ...ready.shipping!, is_test_data: true } },
        bankAccountsConfigured: true,
        activeProductsWithPrice: 1,
        stripeLive: true,
      }),
    ).toEqual(["shipping_rates"]);
  });

  it("only blocks the production deployment", () => {
    expect(isProductionShop({ VERCEL_ENV: "production" })).toBe(true);
    expect(isProductionShop({ SHOP_ENV: "production" })).toBe(true);
    expect(isProductionShop({ VERCEL_ENV: "preview" })).toBe(false);
    expect(isProductionShop({})).toBe(false);
  });
});

describe("sales switch", () => {
  it("keeps checkout closed while sales are off, in every environment", async () => {
    const { isCheckoutOpen } = await import("@/lib/go-live");
    expect(isCheckoutOpen({ salesEnabled: false, production: false, missing: [] })).toBe(false);
    expect(isCheckoutOpen({ salesEnabled: false, production: true, missing: [] })).toBe(false);
    expect(isCheckoutOpen({ salesEnabled: true, production: false, missing: ["stripe_live_keys"] })).toBe(true);
    expect(isCheckoutOpen({ salesEnabled: true, production: true, missing: ["stripe_live_keys"] })).toBe(false);
    expect(isCheckoutOpen({ salesEnabled: true, production: true, missing: [] })).toBe(true);
  });

  it("defaults to off when the setting is missing", async () => {
    const { parsePublicSettings } = await import("@/lib/settings/schema");
    expect(parsePublicSettings([]).salesEnabled).toBe(false);
    expect(parsePublicSettings([{ key: "sales_enabled", value: true }]).salesEnabled).toBe(true);
  });

  it("hides prices by default and always shows them when sales are on", async () => {
    const { parsePublicSettings, showPrices } = await import("@/lib/settings/schema");
    expect(parsePublicSettings([]).pricesVisible).toBe(false);
    expect(showPrices(parsePublicSettings([]))).toBe(false);
    expect(showPrices(parsePublicSettings([{ key: "prices_visible", value: true }]))).toBe(true);
    expect(showPrices(parsePublicSettings([{ key: "sales_enabled", value: true }]))).toBe(true);
  });
});
