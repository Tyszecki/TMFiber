import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { EMPTY_SUMMARY, type Summary } from "./summary";

const DAY = 86_400_000;

/** Statistics for the last `days` days and the period before (for comparison). Admin only. */
export async function loadAnalytics(days: number) {
  const supabase = createAdminClient();
  const now = Date.now();
  const from = new Date(now - days * DAY);
  const prevFrom = new Date(now - 2 * days * DAY);
  const [cur, prev, rfq, prevRfq, products] = await Promise.all([
    supabase.rpc("analytics_summary", { p_from: from.toISOString(), p_to: new Date(now).toISOString() }),
    supabase.rpc("analytics_summary", { p_from: prevFrom.toISOString(), p_to: from.toISOString() }),
    supabase.from("rfq_requests").select("items, country, created_at").gte("created_at", from.toISOString()),
    supabase.from("rfq_requests").select("id", { count: "exact", head: true }).gte("created_at", prevFrom.toISOString()).lt("created_at", from.toISOString()),
    supabase.from("products").select("sku, product_translations(locale, name, slug)"),
  ]);

  // Slug (any language) → product, so product pages viewed in every language are counted together.
  const bySlug = new Map<string, { sku: string; name: string }>();
  for (const p of products.data ?? []) {
    const tr = (p.product_translations as { locale: string; name: string; slug: string }[]) ?? [];
    const name = tr.find((t) => t.locale === "pl")?.name ?? tr[0]?.name ?? p.sku;
    for (const t of tr) bySlug.set(t.slug, { sku: p.sku, name });
  }

  // Wholesale enquiries in the period, per product (real customer interest, independent of tracking).
  const rfqBySku = new Map<string, { requests: number; qty: number }>();
  for (const r of rfq.data ?? []) {
    for (const i of (Array.isArray(r.items) ? r.items : []) as { sku?: string; qty?: number }[]) {
      if (!i.sku) continue;
      const cur = rfqBySku.get(i.sku) ?? { requests: 0, qty: 0 };
      cur.requests += 1;
      cur.qty += Number(i.qty ?? 0);
      rfqBySku.set(i.sku, cur);
    }
  }

  return {
    ready: !cur.error,
    error: cur.error?.message,
    from,
    to: new Date(now),
    current: (cur.data as Summary | null) ?? EMPTY_SUMMARY,
    previous: (prev.data as Summary | null) ?? EMPTY_SUMMARY,
    rfqCount: rfq.data?.length ?? 0,
    prevRfqCount: prevRfq.count ?? 0,
    rfqBySku: [...rfqBySku].map(([sku, v]) => ({ sku, ...v })).sort((a, b) => b.requests - a.requests),
    bySlug,
  };
}
