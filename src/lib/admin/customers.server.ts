import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildCustomers, type CustomerRow, type OrderIn, type ProfileIn, type RfqIn } from "./customers";

const CHUNK = 1000; // Supabase API returns at most 1000 rows per request
const LIMIT = 20000;

/** Reads every row of a query in chunks of 1000 (up to 20 000). */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < LIMIT; from += CHUNK) {
    const { data, error } = await page(from, from + CHUNK - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < CHUNK) break;
  }
  return out;
}

/** All customers (accounts, buyers, enquirers) merged by e-mail. Admin only – call after requireAdmin/assertAdmin. */
export async function loadCustomers(): Promise<CustomerRow[]> {
  const supabase = createAdminClient();
  const [profiles, orders, rfqs] = await Promise.all([
    fetchAll((a, b) =>
      supabase
        .from("profiles")
        .select("id, email, full_name, phone, company_name, vat_id, customer_type, role, created_at, anonymized_at")
        .order("created_at")
        .range(a, b),
    ),
    fetchAll((a, b) =>
      supabase
        .from("orders")
        .select("id, user_id, email, phone, company_name, customer_type, shipping_country, payment_status, currency, total_gross, amount_refunded, created_at, order_items(sku, qty)")
        .order("created_at")
        .range(a, b),
    ),
    fetchAll((a, b) =>
      supabase
        .from("rfq_requests")
        .select("id, email, company_name, contact_name, phone, country, vat_id, status, created_at, items")
        .order("created_at")
        .range(a, b),
    ),
  ]);
  return buildCustomers(
    profiles as ProfileIn[],
    orders.map(({ order_items, ...o }) => ({ ...o, items: order_items ?? [] })) as OrderIn[],
    rfqs.map((r) => ({ ...r, items: Array.isArray(r.items) ? (r.items as RfqIn["items"]) : [] })) as RfqIn[],
  );
}

/** Product list for filter dropdowns (SKU + Polish name). */
export async function loadProductOptions(): Promise<{ sku: string; name: string }[]> {
  const { data } = await createAdminClient()
    .from("products")
    .select("sku, sort_order, product_translations(locale, name)")
    .order("sort_order")
    .order("sku");
  return (data ?? []).map((p) => {
    const tr = (p.product_translations as { locale: string; name: string }[]) ?? [];
    return { sku: p.sku, name: tr.find((t) => t.locale === "pl")?.name ?? tr[0]?.name ?? p.sku };
  });
}
