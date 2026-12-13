import { describe, expect, it } from "vitest";
import { pricesAllowedIn } from "@/lib/geo/price-access";

const whitelist = ["PL", "DE", "UA", "US", "CN"];
const prod = { requireCountry: true };

describe("prices by visitor country", () => {
  it("shows prices only to whitelisted countries", () => {
    expect(pricesAllowedIn("PL", whitelist, prod)).toBe(true);
    expect(pricesAllowedIn("ua", whitelist, prod)).toBe(true);
    expect(pricesAllowedIn("JP", whitelist, prod)).toBe(false);
    expect(pricesAllowedIn("CN", ["PL"], prod)).toBe(false);
    expect(pricesAllowedIn("CN", whitelist, prod)).toBe(true);
  });

  it("never shows prices in Russia or Belarus, even if whitelisted", () => {
    expect(pricesAllowedIn("RU", [...whitelist, "RU"], prod)).toBe(false);
    expect(pricesAllowedIn("BY", [...whitelist, "BY"], prod)).toBe(false);
  });

  it("hides prices when the country is unknown in production (Tor, missing header)", () => {
    expect(pricesAllowedIn(null, whitelist, prod)).toBe(false);
    expect(pricesAllowedIn("", whitelist, prod)).toBe(false);
    expect(pricesAllowedIn("T1", whitelist, prod)).toBe(false);
    expect(pricesAllowedIn(null, whitelist, { requireCountry: false })).toBe(true);
  });
});
