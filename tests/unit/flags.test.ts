import { describe, expect, it } from "vitest";
import { computeOrderFlags, endUserStatementRequired, type FlagInput } from "@/lib/checkout/flags";

const base: FlagInput = {
  customerType: "consumer",
  billingCountry: "PL",
  shippingCountry: "PL",
  viesStatus: null,
  subtotalNet: 100000,
  endUserThresholdNet: 1000000,
  hasEndUserStatement: false,
  totalQty: 1,
  isNewCustomer: true,
  newCustomerMaxQty: 50,
};
const codes = (o: Partial<FlagInput>) => computeOrderFlags({ ...base, ...o }).map((f) => f.code);

describe("computeOrderFlags", () => {
  it("no flags for an ordinary consumer order", () => {
    expect(codes({})).toEqual([]);
  });

  it("flags invalid or unverifiable EU VAT numbers", () => {
    expect(codes({ customerType: "business", billingCountry: "DE", shippingCountry: "DE", viesStatus: "invalid" })).toEqual(["vat_id_invalid"]);
    expect(codes({ customerType: "business", billingCountry: "DE", shippingCountry: "DE", viesStatus: "unavailable" })).toEqual(["vies_unavailable"]);
    expect(codes({ customerType: "business", billingCountry: "DE", shippingCountry: "DE", viesStatus: "valid" })).toEqual([]);
    // Polish and non-EU businesses are not checked in VIES
    expect(codes({ customerType: "business", viesStatus: null })).toEqual([]);
    expect(codes({ customerType: "business", billingCountry: "UA", shippingCountry: "UA" })).toEqual([]);
  });

  it("flags business orders above the threshold without an end-user statement", () => {
    expect(codes({ customerType: "business", subtotalNet: 1000001 })).toEqual(["end_user_statement_missing"]);
    expect(codes({ customerType: "business", subtotalNet: 1000001, hasEndUserStatement: true })).toEqual([]);
    expect(codes({ customerType: "consumer", subtotalNet: 9999999 })).toEqual([]);
    expect(codes({ customerType: "business", subtotalNet: 9999999, endUserThresholdNet: null })).toEqual([]);
  });

  it("flags business deliveries to another country than the company's", () => {
    expect(computeOrderFlags({ ...base, customerType: "business", shippingCountry: "UA" })).toContainEqual({
      code: "shipping_country_differs",
      detail: "PL→UA",
    });
  });

  it("flags restricted Ukrainian regions", () => {
    expect(codes({ shippingCountry: "UA", billingCountry: "UA", shippingRegion: "Херсонська область" })).toEqual(["ua_restricted_region"]);
    expect(codes({ shippingCountry: "UA", billingCountry: "UA", shippingCity: "Lviv" })).toEqual([]);
  });

  it("flags large quantities from new customers", () => {
    expect(codes({ totalQty: 51 })).toEqual(["new_customer_large_quantity"]);
    expect(codes({ totalQty: 51, isNewCustomer: false })).toEqual([]);
    expect(codes({ totalQty: 51, newCustomerMaxQty: null })).toEqual([]);
  });

  it("endUserStatementRequired", () => {
    expect(endUserStatementRequired("business", 11, 10)).toBe(true);
    expect(endUserStatementRequired("business", 10, 10)).toBe(false);
    expect(endUserStatementRequired("consumer", 11, 10)).toBe(false);
    expect(endUserStatementRequired("business", 11, null)).toBe(false);
  });
});
