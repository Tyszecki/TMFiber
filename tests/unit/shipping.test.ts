import { describe, expect, it } from "vitest";
import { quoteShipping, zoneForCountry } from "@/lib/shipping/calculate";
import type { ShippingSettings } from "@/lib/settings/schema";

const settings: ShippingSettings = {
  zones: { PL: ["PL"], EU1: ["DE", "CZ"], UA: ["UA"] },
  rates: {
    PL: [
      { max_weight_kg: 30, net: { PLN: 4900, EUR: 1200 } },
      { max_weight_kg: 5, net: { PLN: 2500, EUR: 600 } },
    ],
    EU1: [{ max_weight_kg: 5, net: { PLN: 7900, EUR: null } }],
  },
  free_shipping_threshold_net: { PLN: 100000, EUR: null },
  is_test_data: true,
};

describe("shipping", () => {
  it("finds the zone", () => {
    expect(zoneForCountry(settings, "de")).toBe("EU1");
    expect(zoneForCountry(settings, "FR")).toBeNull();
  });

  it("picks the smallest weight bracket that fits", () => {
    expect(quoteShipping(settings, "PL", 2, 1000, "PLN")).toEqual({ status: "ok", zone: "PL", net: 2500, free: false });
    expect(quoteShipping(settings, "PL", 5, 1000, "PLN")).toMatchObject({ net: 2500 });
    expect(quoteShipping(settings, "PL", 5.01, 1000, "PLN")).toMatchObject({ net: 4900 });
    expect(quoteShipping(settings, "PL", 31, 1000, "PLN")).toEqual({ status: "too_heavy", zone: "PL" });
  });

  it("applies the free shipping threshold per currency", () => {
    expect(quoteShipping(settings, "PL", 2, 100000, "PLN")).toEqual({ status: "ok", zone: "PL", net: 0, free: true });
    expect(quoteShipping(settings, "PL", 2, 100000, "EUR")).toMatchObject({ net: 600, free: false });
  });

  it("reports missing configuration", () => {
    expect(quoteShipping(null, "PL", 1, 0, "PLN")).toEqual({ status: "not_configured", zone: null });
    expect(quoteShipping(settings, "UA", 1, 0, "EUR")).toEqual({ status: "not_configured", zone: "UA" });
    expect(quoteShipping(settings, "DE", 1, 0, "EUR")).toEqual({ status: "not_configured", zone: "EU1" });
    expect(quoteShipping(settings, "FR", 1, 0, "EUR")).toEqual({ status: "no_zone" });
  });
});
