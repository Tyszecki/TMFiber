import { describe, expect, it } from "vitest";
import { applyShopFilters, availableLengths, filtersToQuery, parseShopFilters } from "@/lib/catalog/filters";
import type { CatalogProduct } from "@/lib/catalog/types";

function product(p: Partial<CatalogProduct> & { sku: string }): CatalogProduct {
  return {
    id: p.sku,
    type: "spool",
    lengthKm: null,
    weightKg: null,
    dimensionsMm: null,
    stockQty: 0,
    allowPreorder: true,
    leadTimeOverride: null,
    sortOrder: 0,
    name: p.sku,
    slug: p.sku.toLowerCase(),
    shortDescription: null,
    image: null,
    prices: { PLN: [], EUR: [] },
    ...p,
  };
}

const tier = (unitNet: number) => [{ minQty: 1, unitNet, compareAtNet: null }];
const products = [
  product({ sku: "SP-25K", lengthKm: 25, stockQty: 3, sortOrder: 50, prices: { PLN: tier(1000), EUR: tier(250) } }),
  product({ sku: "SP-05K", lengthKm: 5, sortOrder: 10, prices: { PLN: tier(500), EUR: tier(120) } }),
  product({ sku: "MOD-SKY", type: "module", sortOrder: 200, prices: { PLN: tier(1500), EUR: tier(350) } }),
  product({ sku: "KIT-25K", type: "kit", lengthKm: 25, allowPreorder: false, sortOrder: 300 }),
];

describe("parseShopFilters", () => {
  it("accepts valid values and ignores garbage", () => {
    expect(parseShopFilters({ type: "kit", length: "25", availability: "in_stock", sort: "price_desc" })).toEqual({
      type: "kit",
      length: 25,
      availability: "in_stock",
      sort: "price_desc",
    });
    expect(parseShopFilters({ type: "<script>", length: "-1", availability: "x", sort: "drop" })).toEqual({
      type: null,
      length: null,
      availability: null,
      sort: "default",
    });
    expect(parseShopFilters({ type: ["module", "kit"] }).type).toBe("module");
  });

  it("round-trips through query parameters", () => {
    const f = parseShopFilters({ type: "spool", sort: "length" });
    expect(filtersToQuery(f)).toEqual({ type: "spool", sort: "length" });
  });
});

describe("applyShopFilters", () => {
  const run = (q: Record<string, string>) =>
    applyShopFilters([...products], parseShopFilters(q), "PLN").map((p) => p.sku);

  it("sorts by sort order by default", () => {
    expect(run({})).toEqual(["SP-05K", "SP-25K", "MOD-SKY", "KIT-25K"]);
  });
  it("filters by type, length and availability", () => {
    expect(run({ type: "spool" })).toEqual(["SP-05K", "SP-25K"]);
    expect(run({ length: "25" })).toEqual(["SP-25K", "KIT-25K"]);
    expect(run({ availability: "in_stock" })).toEqual(["SP-25K"]);
    expect(run({ availability: "preorder" })).toEqual(["SP-05K", "MOD-SKY"]);
  });
  it("sorts by price with unpriced products last", () => {
    expect(run({ sort: "price_asc" })).toEqual(["SP-05K", "SP-25K", "MOD-SKY", "KIT-25K"]);
    expect(run({ sort: "price_desc" })).toEqual(["MOD-SKY", "SP-25K", "SP-05K", "KIT-25K"]);
  });
  it("lists available lengths", () => {
    expect(availableLengths(products)).toEqual([5, 25]);
  });
});
