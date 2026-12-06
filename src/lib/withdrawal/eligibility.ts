/** Withdrawal period: 14 days from delivery; before delivery always possible (PROMPT_SKLEP.md section 8). */
export const WITHDRAWAL_DAYS = 14;

const CLOSED_STATUSES = new Set(["cancelled", "withdrawn", "refunded"]);

export type WithdrawalEligibility =
  | { kind: "eligible"; deadline: string | null }
  | { kind: "expired"; deadline: string }
  | { kind: "closed" };

export function withdrawalEligibility(
  order: { status: string; delivered_at: string | null },
  now: Date,
): WithdrawalEligibility {
  if (CLOSED_STATUSES.has(order.status)) return { kind: "closed" };
  if (!order.delivered_at) return { kind: "eligible", deadline: null };
  const deadline = new Date(order.delivered_at);
  deadline.setUTCDate(deadline.getUTCDate() + WITHDRAWAL_DAYS);
  // The whole last day counts: compare calendar dates in Warsaw.
  const fmt = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(d);
  const deadlineDay = fmt(deadline);
  return fmt(now) <= deadlineDay ? { kind: "eligible", deadline: deadlineDay } : { kind: "expired", deadline: deadlineDay };
}

/** Quantities still available for withdrawal per order item (ordered minus previously withdrawn). */
export function remainingQuantities(
  items: { id: string; qty: number }[],
  previous: { items: unknown }[],
): Record<string, number> {
  const withdrawn: Record<string, number> = {};
  for (const w of previous) {
    for (const it of Array.isArray(w.items) ? (w.items as { order_item_id?: string; qty?: number }[]) : []) {
      if (it.order_item_id && Number.isInteger(it.qty)) withdrawn[it.order_item_id] = (withdrawn[it.order_item_id] ?? 0) + (it.qty as number);
    }
  }
  return Object.fromEntries(items.map((i) => [i.id, Math.max(0, i.qty - (withdrawn[i.id] ?? 0))]));
}
