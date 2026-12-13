import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/admin/slug";
import { baseTiers, tiersFor, validatePriceRows, type CountryPriceRow } from "@/lib/pricing/country-prices";

const row = (currency: "PLN" | "EUR", country: string | null, min_qty: number, unit_net: number): CountryPriceRow => ({
  currency,
  country,
  min_qty,
  unit_net,
  compare_at_net: null,
});

const rows = [
  row("PLN", null, 1, 100_00),
  row("PLN", null, 10, 90_00),
  row("EUR", null, 1, 25_00),
  row("EUR", null, 10, 22_00),
  row("EUR", "UA", 1, 20_00),
];

describe("country prices", () => {
  it("base tiers ignore country prices", () => {
    expect(baseTiers(rows, "EUR").map((t) => t.unitNet)).toEqual([25_00, 22_00]);
  });

  it("a country price list replaces the base list for that country", () => {
    expect(tiersFor(rows, "EUR", "UA").map((t) => t.unitNet)).toEqual([20_00]);
    expect(tiersFor(rows, "EUR", "ua").map((t) => t.unitNet)).toEqual([20_00]);
  });

  it("falls back to the base price for other countries or an unknown country", () => {
    expect(tiersFor(rows, "EUR", "DE").map((t) => t.unitNet)).toEqual([25_00, 22_00]);
    expect(tiersFor(rows, "PLN", null).map((t) => t.unitNet)).toEqual([100_00, 90_00]);
  });

  it("accepts a valid price list", () => {
    expect(validatePriceRows(rows)).toBeNull();
    expect(validatePriceRows([row("PLN", null, 1, 1), row("PLN", "PL", 1, 2)])).toBeNull();
  });

  it("rejects country prices in the wrong currency, blocked countries, duplicates and missing base prices", () => {
    expect(validatePriceRows([row("PLN", null, 1, 1), row("PLN", "UA", 1, 1)])).toBe("currency_mismatch");
    expect(validatePriceRows([row("EUR", null, 1, 1), row("EUR", "RU", 1, 1)])).toBe("country_blocked");
    expect(validatePriceRows([row("EUR", null, 1, 1), row("EUR", "Ukraine", 1, 1)])).toBe("country_invalid");
    expect(validatePriceRows([row("EUR", "UA", 1, 1), row("EUR", "UA", 1, 2), row("EUR", null, 1, 1)])).toBe("duplicate_tier");
    expect(validatePriceRows([row("EUR", "UA", 1, 1)])).toBe("missing_base");
  });
});

describe("slugify", () => {
  it("makes URL slugs from names in any language", () => {
    expect(slugify("Szpula światłowodu 25 km")).toBe("szpula-swiatlowodu-25-km");
    expect(slugify("Łódź – Żółć")).toBe("lodz-zolc");
    expect(slugify("  Modul / Bodenstation (Größe M) ")).toBe("modul-bodenstation-grosse-m");
    expect(slugify("Котушка")).toBe("");
  });
});

describe("suggested country prices", () => {
  it("keeps the Polish price and scales others by purchasing power within limits", async () => {
    const { suggestedFactor, suggestedPrice } = await import("@/lib/pricing/price-levels");
    expect(suggestedFactor("PL")).toBe(1);
    expect(suggestedFactor("DE")).toBeCloseTo(Math.sqrt(109 / 72));
    expect(suggestedFactor("DK")).toBe(1.3);
    expect(suggestedFactor("UA")).toBe(0.85);
    expect(suggestedFactor("XX")).toBeNull();
    expect(suggestedPrice(400_00, "UA")).toBe(340_00);
    expect(suggestedPrice(0, "DE")).toBeNull();
  });
});
