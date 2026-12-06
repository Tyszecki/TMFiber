export type LeadTimeDays = { min: number; max: number };

export type Availability =
  | { kind: "in_stock" }
  | { kind: "preorder"; leadTime: LeadTimeDays }
  | { kind: "unavailable" };

type StockInfo = {
  stockQty: number;
  allowPreorder: boolean;
  leadTimeOverride: LeadTimeDays | null;
};

/**
 * Availability for ordering `qty` units: from stock if enough units are available,
 * otherwise as a pre-order (ordered from the supplier after payment) when allowed.
 */
export function getAvailability(product: StockInfo, qty: number, defaultLeadTime: LeadTimeDays): Availability {
  if (product.stockQty >= Math.max(1, qty)) return { kind: "in_stock" };
  if (product.allowPreorder) return { kind: "preorder", leadTime: product.leadTimeOverride ?? defaultLeadTime };
  return { kind: "unavailable" };
}

/** Working days for dispatch of in-stock items ("1–3 dni robocze"). */
export const IN_STOCK_DISPATCH_BUSINESS_DAYS = { min: 1, max: 3 } as const;

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

/** Calendar date (YYYY-MM-DD) of `now` in Europe/Warsaw. */
export function warsawDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Estimated dispatch window for a pre-order: today (Warsaw) + lead time, as YYYY-MM-DD dates. */
export function estimateShipWindow(now: Date, leadTime: LeadTimeDays): { from: string; to: string } {
  const today = new Date(`${warsawDate(now)}T00:00:00Z`);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { from: iso(addDays(today, leadTime.min)), to: iso(addDays(today, leadTime.max)) };
}

/** Adds working days (Mon–Fri) to a YYYY-MM-DD date. Public holidays are not considered. */
export function addBusinessDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  let added = 0;
  while (added < days) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  return d.toISOString().slice(0, 10);
}

/**
 * Dispatch window stored with an order: in-stock items 1–3 working days, otherwise the
 * longest pre-order lead time among the items.
 */
export function orderShipWindow(
  now: Date,
  items: { availability: Availability }[],
): { from: string; to: string } | null {
  if (!items.length || items.some((i) => i.availability.kind === "unavailable")) return null;
  const preorders = items
    .map((i) => i.availability)
    .filter((a): a is Extract<Availability, { kind: "preorder" }> => a.kind === "preorder");
  if (!preorders.length) {
    const today = warsawDate(now);
    return {
      from: addBusinessDays(today, IN_STOCK_DISPATCH_BUSINESS_DAYS.min),
      to: addBusinessDays(today, IN_STOCK_DISPATCH_BUSINESS_DAYS.max),
    };
  }
  const lead = {
    min: Math.max(...preorders.map((p) => p.leadTime.min)),
    max: Math.max(...preorders.map((p) => p.leadTime.max)),
  };
  return estimateShipWindow(now, lead);
}
