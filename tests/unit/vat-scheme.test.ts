import { describe, expect, it } from "vitest";
import { determineVatScheme, type VatInput } from "@/lib/tax/vat-scheme";

const base: VatInput = {
  country: "PL",
  customerType: "consumer",
  vatIdValid: null,
  ossEnabled: false,
  domesticRate: 23,
  euStandardRates: { DE: 19, FI: 25.5, FR: 20 },
};
const run = (o: Partial<VatInput>) => determineVatScheme({ ...base, ...o });

describe("determineVatScheme", () => {
  it("rule 1: Poland is always domestic 23%", () => {
    expect(run({})).toEqual({ scheme: "domestic", rate: 23, needsVatReview: false });
    expect(run({ customerType: "business", vatIdValid: true })).toEqual({
      scheme: "domestic",
      rate: 23,
      needsVatReview: false,
    });
    expect(run({ country: "pl" }).scheme).toBe("domestic");
  });

  it("rule 2: EU consumer pays Polish VAT without OSS", () => {
    expect(run({ country: "DE" })).toEqual({ scheme: "eu_consumer_pl_vat", rate: 23, needsVatReview: false });
  });

  it("rule 2: EU consumer pays destination VAT with OSS", () => {
    expect(run({ country: "DE", ossEnabled: true })).toEqual({ scheme: "eu_consumer_oss", rate: 19, needsVatReview: false });
    expect(run({ country: "FI", ossEnabled: true }).rate).toBe(25.5);
  });

  it("rule 2: OSS without a configured rate is an error, not a silent 0%", () => {
    expect(() => run({ country: "SE", ossEnabled: true })).toThrow(/SE/);
  });

  it("rule 3: EU business with a valid VAT number → reverse charge 0%", () => {
    expect(run({ country: "DE", customerType: "business", vatIdValid: true })).toEqual({
      scheme: "eu_reverse_charge",
      rate: 0,
      needsVatReview: false,
    });
  });

  it("rule 3: invalid or unverified VAT number → consumer rules + review flag", () => {
    expect(run({ country: "DE", customerType: "business", vatIdValid: false })).toEqual({
      scheme: "eu_consumer_pl_vat",
      rate: 23,
      needsVatReview: true,
    });
    expect(run({ country: "FR", customerType: "business", vatIdValid: null, ossEnabled: true })).toEqual({
      scheme: "eu_consumer_oss",
      rate: 20,
      needsVatReview: true,
    });
  });

  it("rule 4: Ukraine and non-EU NATO countries are export 0% for everyone", () => {
    for (const country of ["UA", "US", "GB", "NO", "TR"]) {
      expect(run({ country })).toEqual({ scheme: "export_zero", rate: 0, needsVatReview: false });
      expect(run({ country, customerType: "business", vatIdValid: false }).rate).toBe(0);
    }
  });
});
