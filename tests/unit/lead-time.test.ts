import { describe, expect, it } from "vitest";
import { estimateShipWindow, getAvailability, warsawDate } from "@/lib/lead-time";

const lead = { min: 21, max: 28 };

describe("getAvailability", () => {
  const base = { stockQty: 5, allowPreorder: true, leadTimeOverride: null };

  it("is in stock when enough units are available", () => {
    expect(getAvailability(base, 1, lead)).toEqual({ kind: "in_stock" });
    expect(getAvailability(base, 5, lead)).toEqual({ kind: "in_stock" });
  });

  it("falls back to pre-order when stock is insufficient", () => {
    expect(getAvailability(base, 6, lead)).toEqual({ kind: "preorder", leadTime: lead });
    expect(getAvailability({ ...base, stockQty: 0 }, 1, lead)).toEqual({ kind: "preorder", leadTime: lead });
  });

  it("uses the product's lead time override", () => {
    const override = { min: 14, max: 21 };
    expect(getAvailability({ ...base, stockQty: 0, leadTimeOverride: override }, 1, lead)).toEqual({
      kind: "preorder",
      leadTime: override,
    });
  });

  it("is unavailable without stock when pre-orders are disabled", () => {
    expect(getAvailability({ ...base, stockQty: 0, allowPreorder: false }, 1, lead)).toEqual({ kind: "unavailable" });
  });
});

describe("estimateShipWindow", () => {
  it("adds the lead time to today's date in Warsaw", () => {
    expect(estimateShipWindow(new Date("2026-12-06T10:00:00Z"), lead)).toEqual({ from: "2026-12-27", to: "2027-01-03" });
  });

  it("uses the Warsaw calendar day around midnight UTC", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Warsaw
    expect(warsawDate(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(estimateShipWindow(new Date("2026-12-31T23:30:00Z"), { min: 1, max: 2 })).toEqual({
      from: "2027-01-02",
      to: "2027-01-03",
    });
  });

  it("handles DST changes without shifting days", () => {
    expect(estimateShipWindow(new Date("2026-03-20T12:00:00Z"), { min: 10, max: 10 })).toEqual({
      from: "2026-03-30",
      to: "2026-03-30",
    });
  });
});
