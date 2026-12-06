import { describe, expect, it } from "vitest";
import { checkoutSchema, hasEndUserStatement, needsViesCheck, shippingAddressOf } from "@/lib/checkout/schema";

const address = { fullName: "Jan Kowalski", street: "Prosta 1", postalCode: "00-001", city: "Warszawa", country: "PL" };
const valid = {
  locale: "pl",
  customerType: "consumer",
  email: " Jan@Example.com ",
  phone: "+48 600 000 000",
  billing: address,
  shippingSameAsBilling: true,
  paymentMethod: "stripe",
  acceptTerms: true,
  noReexport: true,
  lines: [{ productId: "4b2f5a8e-1c3d-4e5f-8a9b-0c1d2e3f4a5b", qty: 2 }],
};
const issues = (v: unknown) => {
  const r = checkoutSchema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}:${i.message}`);
};

describe("checkoutSchema", () => {
  it("accepts a valid consumer order and normalizes the e-mail", () => {
    const r = checkoutSchema.parse(valid);
    expect(r.email).toBe("jan@example.com");
    expect(shippingAddressOf(r).city).toBe("Warszawa");
  });

  it("requires consents", () => {
    expect(issues({ ...valid, acceptTerms: false })).toContain("acceptTerms:consent");
    expect(issues({ ...valid, noReexport: false })).toContain("noReexport:consent");
  });

  it("blocks Russia and Belarus permanently", () => {
    expect(issues({ ...valid, billing: { ...address, country: "RU" } })).toContain("billing.country:countryBlocked");
    expect(issues({ ...valid, billing: { ...address, country: "by" } })).toContain("billing.country:countryBlocked");
  });

  it("business needs company name, VAT id and business-purpose statement", () => {
    expect(issues({ ...valid, customerType: "business" })).toEqual(
      expect.arrayContaining(["companyName:required", "vatId:required", "businessPurpose:consent"]),
    );
    expect(
      issues({ ...valid, customerType: "business", companyName: "ACME", vatId: "DE123456789", businessPurpose: true }),
    ).toEqual([]);
  });

  it("bank transfer only for businesses", () => {
    expect(issues({ ...valid, paymentMethod: "bank_transfer" })).toContain("paymentMethod:paymentMethod");
  });

  it("needs a delivery address when it differs from billing", () => {
    expect(issues({ ...valid, shippingSameAsBilling: false })).toContain("shipping.street:required");
    const r = checkoutSchema.parse({ ...valid, shippingSameAsBilling: false, shipping: { ...address, city: "Kraków" } });
    expect(shippingAddressOf(r).city).toBe("Kraków");
  });

  it("rejects malformed cart lines and contact data", () => {
    expect(issues({ ...valid, lines: [] })).toContain("lines:cart");
    expect(issues({ ...valid, lines: [{ productId: "x", qty: 1 }] })).toContain("lines.0.productId:cart");
    expect(issues({ ...valid, email: "nope" })).toContain("email:email");
    expect(issues({ ...valid, phone: "abc" })).toContain("phone:phone");
  });

  it("helpers", () => {
    expect(needsViesCheck("business", "DE")).toBe(true);
    expect(needsViesCheck("business", "PL")).toBe(false);
    expect(needsViesCheck("business", "UA")).toBe(false);
    expect(needsViesCheck("consumer", "DE")).toBe(false);
    expect(hasEndUserStatement({ endUser: { name: "Army", country: "PL", intendedUse: "Training" } })).toBe(true);
    expect(hasEndUserStatement({ endUser: { name: "Army", country: "", intendedUse: "x" } })).toBe(false);
  });
});
