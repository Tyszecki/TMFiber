import { describe, expect, it } from "vitest";
import { currencyForCountry, defaultCurrencyForLocale, grossFromNet, vatFromNet } from "@/lib/pricing/money";
import { baseTier, pickTier } from "@/lib/pricing/tiers";

describe("vatFromNet (half up, per line)", () => {
  it.each([
    [10000, 23, 2300],
    [1, 23, 0], // 0.23 -> 0
    [2, 23, 0], // 0.46 -> 0
    [3, 23, 1], // 0.69 -> 1
    [50, 23, 12], // 11.5 -> 12 (half up)
    [150, 23, 35], // 34.5 -> 35
    [10000, 25.5, 2550],
    [99, 25.5, 25], // 25.245 -> 25
    [1000, 0, 0],
    [0, 23, 0],
    [12345, 19, 2346], // 2345.55 -> 2346
    [200, 17, 34],
  ])("net %i at %s%% -> %i", (net, rate, vat) => {
    expect(vatFromNet(net, rate)).toBe(vat);
  });

  it("gross = net + vat", () => {
    expect(grossFromNet(129900, 23)).toBe(159777);
  });

  it("rejects fractional minor units and negative rates", () => {
    expect(() => vatFromNet(10.5, 23)).toThrow();
    expect(() => vatFromNet(100, -1)).toThrow();
  });
});

describe("currency", () => {
  it("uses PLN for Poland and EUR elsewhere", () => {
    expect(currencyForCountry("PL")).toBe("PLN");
    expect(currencyForCountry("pl")).toBe("PLN");
    expect(currencyForCountry("DE")).toBe("EUR");
    expect(currencyForCountry("UA")).toBe("EUR");
    expect(currencyForCountry("US")).toBe("EUR");
  });

  it("defaults to PLN for Polish UI and EUR for other languages", () => {
    expect(defaultCurrencyForLocale("pl")).toBe("PLN");
    expect(defaultCurrencyForLocale("uk")).toBe("EUR");
    expect(defaultCurrencyForLocale("de")).toBe("EUR");
  });
});

describe("quantity tiers", () => {
  const tiers = [
    { minQty: 10, unitNet: 950, compareAtNet: null },
    { minQty: 1, unitNet: 1000, compareAtNet: null },
    { minQty: 50, unitNet: 900, compareAtNet: null },
  ];

  it.each([
    [1, 1000],
    [9, 1000],
    [10, 950],
    [49, 950],
    [50, 900],
    [500, 900],
  ])("qty %i -> unit %i", (qty, unit) => {
    expect(pickTier(tiers, qty)?.unitNet).toBe(unit);
  });

  it("returns null for invalid quantities or when no tier applies", () => {
    expect(pickTier(tiers, 0)).toBeNull();
    expect(pickTier(tiers, 1.5)).toBeNull();
    expect(pickTier([{ minQty: 5, unitNet: 1, compareAtNet: null }], 2)).toBeNull();
  });

  it("never charges more per unit for a larger quantity", () => {
    const misconfigured = [
      { minQty: 1, unitNet: 900, compareAtNet: 1000 }, // discounted single-unit price
      { minQty: 10, unitNet: 950, compareAtNet: null },
      { minQty: 50, unitNet: 850, compareAtNet: null },
    ];
    expect(pickTier(misconfigured, 10)?.unitNet).toBe(900);
    expect(pickTier(misconfigured, 50)?.unitNet).toBe(850);
  });

  it("base tier is the lowest minimum quantity", () => {
    expect(baseTier(tiers)?.minQty).toBe(1);
    expect(baseTier([])).toBeNull();
  });
});
