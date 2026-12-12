import { Constants, type Enums } from "@/lib/supabase/database.types";
import { amountMinor, countryCode, isoDate, oneOf, pageNumber, sku, str, type RawParams } from "./list-params";

export const ORDER_SORTS = ["date", "total", "number"] as const;

export type OrderFilters = {
  q: string;
  status?: Enums<"order_status">;
  payment?: Enums<"payment_status">;
  country?: string;
  type?: "consumer" | "business";
  product?: string;
  currency?: "PLN" | "EUR";
  min?: number;
  max?: number;
  from?: string;
  to?: string;
  flagged: boolean;
  sort: (typeof ORDER_SORTS)[number];
  dir: "asc" | "desc";
  page: number;
};

export function parseOrderFilters(params: RawParams): OrderFilters {
  return {
    q: str(params, "q", 80),
    status: oneOf(params, "status", Constants.public.Enums.order_status),
    payment: oneOf(params, "payment", Constants.public.Enums.payment_status),
    country: countryCode(params),
    type: oneOf(params, "type", ["consumer", "business"] as const),
    product: sku(params),
    currency: oneOf(params, "currency", ["PLN", "EUR"] as const),
    min: amountMinor(params, "min"),
    max: amountMinor(params, "max"),
    from: isoDate(params, "from"),
    to: isoDate(params, "to"),
    flagged: str(params, "flagged") === "1",
    sort: oneOf(params, "sort", ORDER_SORTS) ?? "date",
    dir: oneOf(params, "dir", ["asc", "desc"] as const) ?? "desc",
    page: pageNumber(params),
  };
}

export function orderFilterQuery(f: OrderFilters): Record<string, string | undefined> {
  return {
    q: f.q || undefined,
    status: f.status,
    payment: f.payment,
    country: f.country,
    type: f.type,
    product: f.product,
    currency: f.currency,
    min: f.min !== undefined ? String(f.min / 100) : undefined,
    max: f.max !== undefined ? String(f.max / 100) : undefined,
    from: f.from,
    to: f.to,
    flagged: f.flagged ? "1" : undefined,
    sort: f.sort === "date" ? undefined : f.sort,
    dir: f.dir === "desc" ? undefined : f.dir,
  };
}

/** Exclusive upper bound for a `to` day: the next day at 00:00 UTC. */
export function dayAfter(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString();
}
