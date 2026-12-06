import { describe, expect, it } from "vitest";
import { calculateOrder, mergeLines, type PricedProduct } from "@/lib/checkout/calculate";
import { determineVatScheme } from "@/lib/tax/vat-scheme";
import type { ShippingSettings } from "@/lib/settings/schema";

const lead = { min: 21, max: 28 };
const spool: PricedProduct = {
  id: "p1",
  sku: "SP-25K",
  name: "Spool 25 km",
  weightKg: 2.5,
  stockQty: 2,
  allowPreorder: true,
  leadTimeOverride: null,
  tiers: [
    { minQty: 1, unitNet: 99999, compareAtNet: null },
    { minQty: 10, unitNet: 95001, compareAtNet: null },
  ],
};
const skyModule: PricedProduct = { ...spool, id: "p2", sku: "MOD-SKY", name: "Sky", weightKg: 0.4, stockQty: 0, tiers: [{ minQty: 1, unitNet: 150050, compareAtNet: null }] };
const products = new Map([spool, skyModule].map((p) => [p.id, p]));
const shipping: ShippingSettings = {
  zones: { PL: ["PL"], EU1: ["DE"], UA: ["UA"] },
  rates: {
    PL: [{ max_weight_kg: 30, net: { PLN: 4900, EUR: 1200 } }],
    EU1: [{ max_weight_kg: 30, net: { PLN: 14900, EUR: 3500 } }],
    UA: [{ max_weight_kg: 30, net: { PLN: 22900, EUR: 5400 } }],
  },
  free_shipping_threshold_net: null,
  is_test_data: true,
};
const vat = (country: string, customerType: "consumer" | "business" = "consumer", vatIdValid: boolean | null = null) =>
  determineVatScheme({ country, customerType, vatIdValid, ossEnabled: false, domesticRate: 23, euStandardRates: { DE: 19 } });

describe("mergeLines", () => {
  it("sums quantities of the same product", () => {
    expect(mergeLines([{ productId: "a", qty: 2 }, { productId: "b", qty: 1 }, { productId: "a", qty: 3 }])).toEqual([
      { productId: "a", qty: 5 },
      { productId: "b", qty: 1 },
    ]);
  });
});

describe("calculateOrder", () => {
  it("consumer in Poland: 23% per line, rounded half up, plus shipping VAT", () => {
    const q = calculateOrder({
      requested: [{ productId: "p1", qty: 3 }],
      products,
      currency: "PLN",
      vat: vat("PL"),
      defaultLeadTime: lead,
      shippingSettings: shipping,
      shippingCountry: "PL",
    });
    expect(q.lines[0]).toMatchObject({ unitNet: 99999, lineNet: 299997, lineVat: 68999, lineGross: 368996 });
    // 299997 * 0.23 = 68999.31 -> 68999
    expect(q.shippingNet).toBe(4900);
    expect(q.shippingVat).toBe(1127);
    expect(q.vatTotal).toBe(68999 + 1127);
    expect(q.totalGross).toBe(299997 + 4900 + 68999 + 1127);
    expect(q.totalWeightKg).toBe(7.5);
    expect(q.problems).toEqual([]);
    expect(q.lines[0].availability.kind).toBe("preorder"); // 3 > stock 2
  });

  it("applies the quantity tier to the merged quantity", () => {
    const q = calculateOrder({
      requested: [{ productId: "p1", qty: 6 }, { productId: "p1", qty: 4 }],
      products,
      currency: "PLN",
      vat: vat("PL"),
      defaultLeadTime: lead,
      shippingSettings: shipping,
      shippingCountry: null,
    });
    expect(q.lines).toHaveLength(1);
    expect(q.lines[0]).toMatchObject({ qty: 10, unitNet: 95001, lineNet: 950010 });
    expect(q.shipping).toBeNull();
  });

  it("EU business with valid VAT: reverse charge, 0% on goods and shipping", () => {
    const q = calculateOrder({
      requested: [{ productId: "p1", qty: 1 }, { productId: "p2", qty: 1 }],
      products,
      currency: "EUR",
      vat: vat("DE", "business", true),
      defaultLeadTime: lead,
      shippingSettings: shipping,
      shippingCountry: "DE",
    });
    expect(q.vat.scheme).toBe("eu_reverse_charge");
    expect(q.vatTotal).toBe(0);
    expect(q.shippingNet).toBe(3500);
    expect(q.totalGross).toBe(99999 + 150050 + 3500);
  });

  it("Ukraine: export 0%", () => {
    const q = calculateOrder({
      requested: [{ productId: "p2", qty: 2 }],
      products,
      currency: "EUR",
      vat: vat("UA"),
      defaultLeadTime: lead,
      shippingSettings: shipping,
      shippingCountry: "UA",
    });
    expect(q.vat).toMatchObject({ scheme: "export_zero", rate: 0 });
    expect(q.totalGross).toBe(300100 + 5400);
  });

  it("reports unknown products, missing prices, stock and shipping problems", () => {
    const noPrice = { ...spool, id: "p3", tiers: [] };
    const noStock = { ...spool, id: "p4", stockQty: 0, allowPreorder: false };
    const q = calculateOrder({
      requested: [{ productId: "x", qty: 1 }, { productId: "p3", qty: 1 }, { productId: "p4", qty: 1 }],
      products: new Map([[noPrice.id, noPrice], [noStock.id, noStock]]),
      currency: "PLN",
      vat: vat("PL"),
      defaultLeadTime: lead,
      shippingSettings: null,
      shippingCountry: "PL",
    });
    expect(q.problems).toEqual([
      { code: "product_unavailable", productId: "x" },
      { code: "price_missing", productId: "p3" },
      { code: "out_of_stock", productId: "p4" },
      { code: "shipping_not_configured" },
    ]);
  });

  it("empty cart is a problem", () => {
    const q = calculateOrder({ requested: [], products, currency: "PLN", vat: vat("PL"), defaultLeadTime: lead, shippingSettings: shipping, shippingCountry: "PL" });
    expect(q.problems).toContainEqual({ code: "empty_cart" });
  });
});
