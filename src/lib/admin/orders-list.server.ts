import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { PAGE_SIZE, safeIlike } from "./list-params";
import { dayAfter, type OrderFilters } from "./orders-list";

const COLUMNS =
  "id, number, email, phone, company_name, vat_id, status, payment_status, payment_method, customer_type, shipping_country, currency, total_gross, amount_refunded, created_at, paid_at, flags";

/** Filtered, sorted order list. `all` = no pagination (CSV export, max 5000). */
export async function queryOrders(f: OrderFilters, opts: { all?: boolean } = {}) {
  const items = f.product ? "order_items!inner(sku, name_snapshot, qty)" : "order_items(sku, name_snapshot, qty)";
  let q = createAdminClient().from("orders").select(`${COLUMNS}, ${items}`, { count: "exact" });
  if (f.status) q = q.eq("status", f.status);
  if (f.payment) q = q.eq("payment_status", f.payment);
  if (f.country) q = q.eq("shipping_country", f.country);
  if (f.type) q = q.eq("customer_type", f.type);
  if (f.product) q = q.eq("order_items.sku", f.product);
  if (f.currency) q = q.eq("currency", f.currency);
  if (f.min !== undefined) q = q.gte("total_gross", f.min);
  if (f.max !== undefined) q = q.lte("total_gross", f.max);
  if (f.from) q = q.gte("created_at", `${f.from}T00:00:00Z`);
  if (f.to) q = q.lt("created_at", dayAfter(f.to));
  if (f.flagged) q = q.neq("flags", "[]");
  const text = safeIlike(f.q);
  if (text) q = q.or(`number.ilike.%${text}%,email.ilike.%${text}%,company_name.ilike.%${text}%,phone.ilike.%${text}%,vat_id.ilike.%${text}%`);
  const column = f.sort === "total" ? "total_gross" : f.sort === "number" ? "number" : "created_at";
  q = q.order(column, { ascending: f.dir === "asc" });
  const from = opts.all ? 0 : (f.page - 1) * PAGE_SIZE;
  const to = opts.all ? 4999 : from + PAGE_SIZE - 1;
  const { data, count, error } = await q.range(from, to);
  // PGRST103 = page past the end of the list (e.g. after narrowing filters): show it empty.
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const total = count ?? 0;
  return { orders: data ?? [], total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
