/** Spool lengths offered by the supplier (km). Source: PROMPT_SKLEP.md section 16. */
export const SPOOL_LENGTHS_KM = [5, 10, 15, 20, 25, 30, 35, 40, 50] as const;

/** Most popular lengths, highlighted in the UI. */
export const POPULAR_SPOOL_LENGTHS_KM: readonly number[] = [25, 30, 35];

/**
 * Default lead time (days from payment to dispatch) used until the value from
 * the `settings` table is available. Owner can change it in the admin panel.
 */
export const DEFAULT_LEAD_TIME_DAYS = { min: 21, max: 28 } as const;
