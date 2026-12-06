import { isEuCountry } from "@/lib/countries";
import { isRestrictedUkrainianRegion } from "./ukraine-regions";

export type FlagCode =
  | "vat_id_invalid"
  | "vies_unavailable"
  | "end_user_statement_missing"
  | "shipping_country_differs"
  | "ua_restricted_region"
  | "new_customer_large_quantity";

export type OrderFlag = { code: FlagCode; detail?: string };

export type FlagInput = {
  customerType: "consumer" | "business";
  billingCountry: string;
  shippingCountry: string;
  shippingRegion?: string | null;
  shippingCity?: string | null;
  /** VIES result for EU businesses outside Poland; null when not checked. */
  viesStatus: "valid" | "invalid" | "unavailable" | null;
  subtotalNet: number;
  /** Business order value (net) above which an end-user statement is required; null = not configured. */
  endUserThresholdNet: number | null;
  hasEndUserStatement: boolean;
  totalQty: number;
  isNewCustomer: boolean;
  newCustomerMaxQty: number | null;
};

/** Reasons to hold a paid order for manual verification (section 9). The admin decides. */
export function computeOrderFlags(input: FlagInput): OrderFlag[] {
  const flags: OrderFlag[] = [];
  const business = input.customerType === "business";
  const euBusinessAbroad = business && isEuCountry(input.billingCountry) && input.billingCountry.toUpperCase() !== "PL";

  if (euBusinessAbroad && input.viesStatus === "invalid") flags.push({ code: "vat_id_invalid" });
  if (euBusinessAbroad && (input.viesStatus === "unavailable" || input.viesStatus === null)) {
    flags.push({ code: "vies_unavailable" });
  }

  if (
    business &&
    input.endUserThresholdNet != null &&
    input.subtotalNet > input.endUserThresholdNet &&
    !input.hasEndUserStatement
  ) {
    flags.push({ code: "end_user_statement_missing" });
  }

  if (business && input.billingCountry.toUpperCase() !== input.shippingCountry.toUpperCase()) {
    flags.push({
      code: "shipping_country_differs",
      detail: `${input.billingCountry.toUpperCase()}→${input.shippingCountry.toUpperCase()}`,
    });
  }

  if (input.shippingCountry.toUpperCase() === "UA" && isRestrictedUkrainianRegion(input.shippingRegion, input.shippingCity)) {
    flags.push({ code: "ua_restricted_region" });
  }

  if (input.isNewCustomer && input.newCustomerMaxQty != null && input.totalQty > input.newCustomerMaxQty) {
    flags.push({ code: "new_customer_large_quantity", detail: String(input.totalQty) });
  }

  return flags;
}

/** End-user statement is required for business orders above the configured net value. */
export function endUserStatementRequired(
  customerType: "consumer" | "business",
  subtotalNet: number,
  thresholdNet: number | null,
): boolean {
  return customerType === "business" && thresholdNet != null && subtotalNet > thresholdNet;
}
