import type { AppLocale } from "@/i18n/routing";
import type { LeadTimeDays } from "@/lib/lead-time";
import type { Currency } from "@/lib/pricing/money";
import type { PriceTier } from "@/lib/pricing/tiers";

export type ProductType = "spool" | "module" | "kit" | "accessory";
export type LocalizedText = Partial<Record<AppLocale, string>>;

export type SpecItem = { label: LocalizedText; value: string | LocalizedText };

export type GpsrInfo = {
  manufacturer?: { name?: string; address?: string; contact?: string } | null;
  eu_responsible?: { name?: string; address?: string; contact?: string } | null;
  model_id?: string | null;
  warnings?: LocalizedText | null;
};

export type ProductImage = { url: string; alt: string };

export type ProductDocument = {
  kind: "datasheet" | "ce_declaration" | "manual";
  locale: AppLocale | null;
  url: string;
  fileName: string;
};

/** Product as shown on listings (already localized). */
export type CatalogProduct = {
  id: string;
  sku: string;
  type: ProductType;
  lengthKm: number | null;
  weightKg: number | null;
  /** Outer dimensions in millimetres (height, diameter, ...), if known. */
  dimensionsMm: Record<string, number> | null;
  stockQty: number;
  allowPreorder: boolean;
  leadTimeOverride: LeadTimeDays | null;
  sortOrder: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  image: ProductImage | null;
  /** Price tiers per currency, sorted by min quantity. */
  prices: Record<Currency, PriceTier[]>;
};

/** Full product for the product page. */
export type ProductDetail = CatalogProduct & {
  /** Locale of the translation actually used (may be a fallback). */
  contentLocale: AppLocale;
  /** Slug per locale, for the language switcher and hreflang links. */
  slugs: Partial<Record<AppLocale, string>>;
  descriptionMd: string | null;
  inTheBox: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  specs: SpecItem[];
  gpsr: GpsrInfo;
  hsCode: string | null;
  images: ProductImage[];
  documents: ProductDocument[];
  /** Lowest single-unit net price of the 30 days before the current price (Omnibus). */
  lowestPrice30d: Record<Currency, number | null>;
};
