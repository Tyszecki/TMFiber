import { describe, expect, it } from "vitest";
import { eurFromPln, marginOf, parseMajor, parseRate, readRates, saleForMarkup, sliderRange, unitCostPln } from "@/lib/pricing/margin";

describe("unitCostPln", () => {
  it("converts USD cents at the rate and adds extra costs", () => {
    expect(unitCostPln(10000, 4, 0)).toBe(40000); // 100 USD × 4 = 400 zł
    expect(unitCostPln(10000, 3.6512, 2500)).toBe(36512 + 2500);
  });
  it("returns null without a price or a valid rate", () => {
    expect(unitCostPln(null, 4)).toBeNull();
    expect(unitCostPln(10000, null)).toBeNull();
    expect(unitCostPln(10000, 0)).toBeNull();
  });
});

describe("marginOf", () => {
  it("gives amount, margin on price and markup on cost", () => {
    const m = marginOf(150000, 100000);
    expect(m.amount).toBe(50000);
    expect(m.percentOfPrice).toBeCloseTo(33.333, 2);
    expect(m.markupPercent).toBe(50);
  });
  it("can be negative", () => {
    expect(marginOf(80000, 100000).amount).toBe(-20000);
  });
  it("handles zero price and cost", () => {
    expect(marginOf(0, 100).percentOfPrice).toBeNull();
    expect(marginOf(100, 0).markupPercent).toBeNull();
  });
});

describe("saleForMarkup / eurFromPln / sliderRange", () => {
  it("rounds to whole units", () => {
    expect(saleForMarkup(123456, 50)).toBe(185200);
    expect(saleForMarkup(100000, -100)).toBe(0);
  });
  it("converts PLN to whole euros", () => {
    expect(eurFromPln(422000, 4.22)).toBe(100000);
    expect(eurFromPln(100000, null)).toBeNull();
  });
  it("slider is 0–10 000 zł, longer only for a higher current price", () => {
    expect(sliderRange(null)).toEqual({ min: 0, max: 1_000_000 });
    expect(sliderRange(150000)).toEqual({ min: 0, max: 1_000_000 });
    expect(sliderRange(1_154_400)).toEqual({ min: 0, max: 1_200_000 });
  });
});

describe("parsing", () => {
  it("parses money", () => {
    expect(parseMajor("315")).toBe(31500);
    expect(parseMajor("12,5")).toBe(1250);
    expect(parseMajor("")).toBeNull();
    expect(parseMajor("abc")).toBeNaN();
    expect(parseMajor("1.234")).toBeNaN();
  });
  it("parses rates", () => {
    expect(parseRate("3,6512")).toBe(3.6512);
    expect(parseRate("")).toBeNull();
    expect(parseRate("-1")).toBeNull();
  });
  it("reads stored rates defensively", () => {
    expect(readRates(null)).toEqual({ USD_PLN: null, EUR_PLN: null, date: null, source: null });
    expect(readRates({ USD_PLN: 3.6, EUR_PLN: "x", date: "2026-12-15", source: "NBP" })).toEqual({ USD_PLN: 3.6, EUR_PLN: null, date: "2026-12-15", source: "NBP" });
  });
});
