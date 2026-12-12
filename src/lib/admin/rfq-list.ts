import { Constants, type Enums } from "@/lib/supabase/database.types";
import { countryCode, isoDate, oneOf, pageNumber, sku, str, type RawParams } from "./list-params";

export const RFQ_SORTS = ["date", "company"] as const;

export type RfqFilters = {
  q: string;
  status?: Enums<"rfq_status">;
  country?: string;
  product?: string;
  from?: string;
  to?: string;
  sort: (typeof RFQ_SORTS)[number];
  dir: "asc" | "desc";
  page: number;
};

export function parseRfqFilters(params: RawParams): RfqFilters {
  return {
    q: str(params, "q", 80),
    status: oneOf(params, "status", Constants.public.Enums.rfq_status),
    country: countryCode(params),
    product: sku(params),
    from: isoDate(params, "from"),
    to: isoDate(params, "to"),
    sort: oneOf(params, "sort", RFQ_SORTS) ?? "date",
    dir: oneOf(params, "dir", ["asc", "desc"] as const) ?? "desc",
    page: pageNumber(params),
  };
}

export function rfqFilterQuery(f: RfqFilters): Record<string, string | undefined> {
  return {
    q: f.q || undefined,
    status: f.status,
    country: f.country,
    product: f.product,
    from: f.from,
    to: f.to,
    sort: f.sort === "date" ? undefined : f.sort,
    dir: f.dir === "desc" ? undefined : f.dir,
  };
}
