import { isEuCountry } from "@/lib/countries";

export type VatScheme = "domestic" | "eu_consumer_pl_vat" | "eu_consumer_oss" | "eu_reverse_charge" | "export_zero";

export type VatInput = {
  /** Delivery country (ISO alpha-2). */
  country: string;
  customerType: "consumer" | "business";
  /** Result of the VIES check: true valid, false invalid, null unknown / service unavailable. */
  vatIdValid: boolean | null;
  ossEnabled: boolean;
  /** Polish standard rate (23). */
  domesticRate: number;
  /** Standard rates per EU country, e.g. { DE: 19 }. */
  euStandardRates: Record<string, number>;
};

export type VatDecision = {
  scheme: VatScheme;
  /** Rate in percent applied to every line and shipping. */
  rate: number;
  /** Business customer who must be verified manually (invalid / unverified EU VAT number). */
  needsVatReview: boolean;
};

/**
 * VAT rules (PROMPT_SKLEP.md section 5):
 * 1. Delivery to Poland: Polish rate for consumers and businesses.
 * 2. EU consumer abroad: Polish rate, or the destination's standard rate when OSS is enabled.
 * 3. EU business with a VIES-valid VAT number: 0%, reverse charge. Invalid/unverified → consumer rules + review flag.
 * 4. Outside the EU (Ukraine, non-EU NATO countries): export, 0%.
 */
export function determineVatScheme(input: VatInput): VatDecision {
  const country = input.country.toUpperCase();

  if (country === "PL") {
    return { scheme: "domestic", rate: input.domesticRate, needsVatReview: false };
  }

  if (!isEuCountry(country)) {
    return { scheme: "export_zero", rate: 0, needsVatReview: false };
  }

  if (input.customerType === "business" && input.vatIdValid === true) {
    return { scheme: "eu_reverse_charge", rate: 0, needsVatReview: false };
  }

  const needsVatReview = input.customerType === "business";
  if (input.ossEnabled) {
    const rate = input.euStandardRates[country];
    if (rate === undefined) throw new Error(`Missing standard VAT rate for ${country}`);
    return { scheme: "eu_consumer_oss", rate, needsVatReview };
  }
  return { scheme: "eu_consumer_pl_vat", rate: input.domesticRate, needsVatReview };
}
