/** Helpers for admin list pages: parsing `searchParams` safely and building links back to them. */

export type RawParams = Record<string, string | string[] | undefined>;

export const PAGE_SIZE = 50;

export function str(params: RawParams, key: string, max = 120): string {
  const v = params[key];
  const s = Array.isArray(v) ? v[0] : v;
  return typeof s === "string" ? s.trim().slice(0, max) : "";
}

export function oneOf<T extends string>(params: RawParams, key: string, allowed: readonly T[]): T | undefined {
  const v = str(params, key, 60);
  return (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
}

/** `YYYY-MM-DD` or undefined. */
export function isoDate(params: RawParams, key: string): string | undefined {
  const v = str(params, key, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  return Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? undefined : v;
}

/** Amount typed in major units ("1 200,50") → minor units, or undefined. */
export function amountMinor(params: RawParams, key: string): number | undefined {
  const v = str(params, key, 20).replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return undefined;
  return Math.round(Number(v) * 100);
}

export function pageNumber(params: RawParams): number {
  const n = Number.parseInt(str(params, "page", 6), 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function countryCode(params: RawParams, key = "country"): string | undefined {
  const v = str(params, key, 2).toUpperCase();
  return /^[A-Z]{2}$/.test(v) ? v : undefined;
}

export function sku(params: RawParams, key = "product"): string | undefined {
  const v = str(params, key, 60);
  return /^[A-Za-z0-9._-]+$/.test(v) ? v : undefined;
}

/** Is an ISO timestamp inside [from, to] (whole days, UTC)? */
export function inDateRange(at: string | null | undefined, from?: string, to?: string): boolean {
  if (!from && !to) return true;
  if (!at) return false;
  const day = at.slice(0, 10);
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

export function paginate<T>(rows: T[], page: number, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  return { rows: rows.slice((current - 1) * size, current * size), page: current, pages, total: rows.length };
}

/** Query string for a link, dropping empty values. */
export function queryString(values: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** Text for `ilike` filters: strips characters that have a meaning in PostgREST `or()` syntax. */
export function safeIlike(q: string): string {
  return q.replace(/[%,()*\\]/g, "").trim();
}
