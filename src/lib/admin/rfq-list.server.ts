import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { PAGE_SIZE, safeIlike } from "./list-params";
import { dayAfter } from "./orders-list";
import type { RfqFilters } from "./rfq-list";

/** Filtered, sorted wholesale enquiries. `all` = no pagination (CSV export, max 5000). */
export async function queryRfqs(f: RfqFilters, opts: { all?: boolean } = {}) {
  let q = createAdminClient().from("rfq_requests").select("*", { count: "exact" });
  if (f.status) q = q.eq("status", f.status);
  if (f.country) q = q.eq("country", f.country);
  if (f.product) q = q.contains("items", [{ sku: f.product }]);
  if (f.from) q = q.gte("created_at", `${f.from}T00:00:00Z`);
  if (f.to) q = q.lt("created_at", dayAfter(f.to));
  const text = safeIlike(f.q);
  if (text) q = q.or(`company_name.ilike.%${text}%,contact_name.ilike.%${text}%,email.ilike.%${text}%,phone.ilike.%${text}%,vat_id.ilike.%${text}%,message.ilike.%${text}%`);
  q = q.order(f.sort === "company" ? "company_name" : "created_at", { ascending: f.dir === "asc" });
  const from = opts.all ? 0 : (f.page - 1) * PAGE_SIZE;
  const to = opts.all ? 4999 : from + PAGE_SIZE - 1;
  const { data, count, error } = await q.range(from, to);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const total = count ?? 0;
  return { rfqs: data ?? [], total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
