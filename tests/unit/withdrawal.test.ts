import { describe, expect, it } from "vitest";
import { remainingQuantities, withdrawalEligibility } from "@/lib/withdrawal/eligibility";

describe("withdrawalEligibility", () => {
  const now = new Date("2026-12-20T10:00:00Z");
  it("is always possible before delivery", () => {
    expect(withdrawalEligibility({ status: "paid", delivered_at: null }, now)).toEqual({ kind: "eligible", deadline: null });
    expect(withdrawalEligibility({ status: "awaiting_payment", delivered_at: null }, now).kind).toBe("eligible");
  });
  it("allows 14 days from delivery, including the last day", () => {
    expect(withdrawalEligibility({ status: "delivered", delivered_at: "2026-12-06T09:00:00Z" }, now)).toEqual({
      kind: "eligible",
      deadline: "2026-12-20",
    });
    expect(withdrawalEligibility({ status: "delivered", delivered_at: "2026-12-05T09:00:00Z" }, now)).toEqual({
      kind: "expired",
      deadline: "2026-12-19",
    });
  });
  it("is closed for cancelled, withdrawn or refunded orders", () => {
    for (const status of ["cancelled", "withdrawn", "refunded"]) {
      expect(withdrawalEligibility({ status, delivered_at: null }, now)).toEqual({ kind: "closed" });
    }
  });
});

describe("remainingQuantities", () => {
  it("subtracts quantities from earlier withdrawals", () => {
    expect(
      remainingQuantities(
        [{ id: "a", qty: 3 }, { id: "b", qty: 1 }],
        [{ items: [{ order_item_id: "a", qty: 2 }] }, { items: [{ order_item_id: "a", qty: 5 }, { order_item_id: "b", qty: 0 }] }],
      ),
    ).toEqual({ a: 0, b: 1 });
  });
});
