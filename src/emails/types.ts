import type { AppLocale } from "@/i18n/routing";

/** Data shared by order e-mails (plain, serializable). */
export type OrderEmailData = {
  locale: AppLocale;
  brand: string;
  number: string;
  createdAt: string;
  currency: "PLN" | "EUR";
  customerType: "consumer" | "business";
  vatScheme: "domestic" | "eu_consumer_pl_vat" | "eu_consumer_oss" | "eu_reverse_charge" | "export_zero";
  vatRate: number;
  lines: { name: string; sku: string; qty: number; lineNet: number; lineGross: number }[];
  subtotalNet: number;
  shippingNet: number;
  vatTotal: number;
  totalGross: number;
  shipFrom: string | null;
  shipTo: string | null;
};

export type CompanyFooterData = {
  legalName: string | null;
  address: string | null;
  vatId: string | null;
  email: string | null;
  phones: string[];
};

export type EmailLinks = {
  /** Absolute URL of the public withdrawal page in the customer's language. */
  withdrawal: string;
  site: string;
};
