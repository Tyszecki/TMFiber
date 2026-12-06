/** Spool lengths in the offer (km). Source: "Fiber Optic Spool SPECS.pdf" from the owner (2026-12-07). */
export const SPOOL_LENGTHS_KM = [1, 2, 3, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 90] as const;

/** Most popular lengths, highlighted in the UI. */
export const POPULAR_SPOOL_LENGTHS_KM: readonly number[] = [25, 30, 35];

/**
 * Default lead time (days from payment to dispatch) used until the value from
 * the `settings` table is available. Owner can change it in the admin panel.
 */
export const DEFAULT_LEAD_TIME_DAYS = { min: 7, max: 14 } as const;
