import type { CatalogProduct } from "./types";

/** Spools with a known length, shortest first (the spool comparison table). */
export function spoolsByLength<T extends Pick<CatalogProduct, "type" | "lengthKm" | "sortOrder">>(catalog: T[]): (T & { lengthKm: number })[] {
  return catalog
    .filter((p): p is T & { lengthKm: number } => p.type === "spool" && p.lengthKm != null)
    .sort((a, b) => a.lengthKm - b.lengthKm || a.sortOrder - b.sortOrder);
}

/**
 * Shortest spool that is not shorter than the planned distance. `null` when the distance is
 * not a positive number or longer than every spool. No safety margin is added: the buyer decides on reserve.
 */
export function recommendSpool<T extends { lengthKm: number }>(spools: T[], distanceKm: number): T | null {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return null;
  return spools.filter((s) => s.lengthKm >= distanceKm).sort((a, b) => a.lengthKm - b.lengthKm)[0] ?? null;
}
