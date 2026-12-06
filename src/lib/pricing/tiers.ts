export type PriceTier = { minQty: number; unitNet: number; compareAtNet: number | null };

/** Sorts tiers ascending by minimum quantity. */
export function sortTiers<T extends PriceTier>(tiers: T[]): T[] {
  return [...tiers].sort((a, b) => a.minQty - b.minQty);
}

/**
 * Tier that applies to `qty` units of one product (total quantity of that product in the cart):
 * the tier with the highest min_qty that is <= qty. Null when no tier applies.
 */
export function pickTier<T extends PriceTier>(tiers: T[], qty: number): T | null {
  if (!Number.isInteger(qty) || qty < 1) return null;
  let best: T | null = null;
  for (const tier of tiers) {
    if (tier.minQty <= qty && (!best || tier.minQty > best.minQty)) best = tier;
  }
  return best;
}

/** Base (single-unit or lowest-quantity) tier, used for "from" prices on listings. */
export function baseTier<T extends PriceTier>(tiers: T[]): T | null {
  return sortTiers(tiers)[0] ?? null;
}
