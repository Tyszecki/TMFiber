import type { Currency } from "@/lib/pricing/money";
import { baseTier } from "@/lib/pricing/tiers";
import type { CatalogProduct, ProductType } from "./types";

export const PRODUCT_TYPES: ProductType[] = ["spool", "module", "kit", "accessory"];
export const SORTS = ["default", "price_asc", "price_desc", "length"] as const;
export type Sort = (typeof SORTS)[number];
export type AvailabilityFilter = "in_stock" | "preorder";

export type ShopFilters = {
  type: ProductType | null;
  length: number | null;
  availability: AvailabilityFilter | null;
  sort: Sort;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Parses untrusted query parameters into valid filters (unknown values are ignored). */
export function parseShopFilters(params: RawParams): ShopFilters {
  const type = first(params.type);
  const length = Number(first(params.length));
  const availability = first(params.availability);
  const sort = first(params.sort);
  return {
    type: PRODUCT_TYPES.includes(type as ProductType) ? (type as ProductType) : null,
    length: Number.isFinite(length) && length > 0 && length <= 1000 ? length : null,
    availability: availability === "in_stock" || availability === "preorder" ? availability : null,
    sort: SORTS.includes(sort as Sort) ? (sort as Sort) : "default",
  };
}

/** Query object for links: only non-default values, so URLs stay short. */
export function filtersToQuery(filters: ShopFilters): Record<string, string> {
  const q: Record<string, string> = {};
  if (filters.type) q.type = filters.type;
  if (filters.length != null) q.length = String(filters.length);
  if (filters.availability) q.availability = filters.availability;
  if (filters.sort !== "default") q.sort = filters.sort;
  return q;
}

export function applyShopFilters(products: CatalogProduct[], filters: ShopFilters, currency: Currency) {
  const filtered = products.filter((p) => {
    if (filters.type && p.type !== filters.type) return false;
    if (filters.length != null && p.lengthKm !== filters.length) return false;
    if (filters.availability === "in_stock" && p.stockQty <= 0) return false;
    if (filters.availability === "preorder" && !(p.stockQty <= 0 && p.allowPreorder)) return false;
    return true;
  });

  const price = (p: CatalogProduct) => baseTier(p.prices[currency])?.unitNet ?? Number.POSITIVE_INFINITY;
  const byDefault = (a: CatalogProduct, b: CatalogProduct) => a.sortOrder - b.sortOrder || a.sku.localeCompare(b.sku);

  switch (filters.sort) {
    case "price_asc":
      return filtered.sort((a, b) => price(a) - price(b) || byDefault(a, b));
    case "price_desc":
      return filtered.sort((a, b) => {
        const pa = price(a) === Infinity ? -1 : price(a);
        const pb = price(b) === Infinity ? -1 : price(b);
        return pb - pa || byDefault(a, b);
      });
    case "length":
      return filtered.sort((a, b) => (a.lengthKm ?? Infinity) - (b.lengthKm ?? Infinity) || byDefault(a, b));
    default:
      return filtered.sort(byDefault);
  }
}

/** Lengths present in the catalog (for the length filter). */
export function availableLengths(products: CatalogProduct[]): number[] {
  return [...new Set(products.map((p) => p.lengthKm).filter((l): l is number => l != null))].sort((a, b) => a - b);
}
