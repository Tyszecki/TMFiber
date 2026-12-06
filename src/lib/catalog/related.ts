import type { CatalogProduct } from "./types";

/**
 * Related products: same length first (spool ↔ kit), then modules for spools/kits,
 * then other products of the same type. Excludes the product itself.
 */
export function relatedProducts(product: Pick<CatalogProduct, "id" | "type" | "lengthKm">, catalog: CatalogProduct[], limit = 4) {
  const others = catalog.filter((p) => p.id !== product.id);
  const score = (p: CatalogProduct) => {
    if (product.lengthKm != null && p.lengthKm === product.lengthKm) return 0;
    if ((product.type === "spool" || product.type === "kit") && p.type === "module") return 1;
    if (product.type === "module" && p.type === "kit") return 1;
    if (p.type === product.type) return 2;
    return 3;
  };
  return others
    .map((p) => ({ p, s: score(p) }))
    .filter(({ s }) => s < 3)
    .sort((a, b) => a.s - b.s || a.p.sortOrder - b.p.sortOrder)
    .slice(0, limit)
    .map(({ p }) => p);
}
