import type { AppLocale } from "@/i18n/routing";
import { localizedText } from "./localize";
import type { ProductDetail } from "./types";

export type SpecRowLabels = {
  length: string;
  dimensions: string;
  weight: string;
  dimension: Record<"diameter" | "height" | "length" | "width", string>;
};

const KNOWN_DIMENSIONS = ["diameter", "height", "length", "width"] as const;

/**
 * Specification rows shown on the product page and in the generated datasheet:
 * length, the product's own specs, dimensions and mass. Only data from the catalog – nothing is added.
 */
export function buildSpecRows(
  product: Pick<ProductDetail, "lengthKm" | "specs" | "dimensionsMm" | "weightKg">,
  locale: AppLocale,
  labels: SpecRowLabels,
  formatNumber: (n: number) => string,
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (product.lengthKm != null) rows.push({ label: labels.length, value: `${formatNumber(product.lengthKm)} km` });
  for (const spec of product.specs) {
    const label = localizedText(spec.label, locale);
    const value = localizedText(spec.value, locale);
    if (label && value) rows.push({ label, value });
  }
  if (product.dimensionsMm) {
    const parts = Object.entries(product.dimensionsMm).map(([key, value]) => {
      const name = (KNOWN_DIMENSIONS as readonly string[]).includes(key) ? labels.dimension[key as (typeof KNOWN_DIMENSIONS)[number]] : key;
      return `${name} ${formatNumber(value)} mm`;
    });
    if (parts.length) rows.push({ label: labels.dimensions, value: parts.join(", ") });
  }
  if (product.weightKg != null) rows.push({ label: labels.weight, value: `${formatNumber(product.weightKg)} kg` });
  return rows;
}
