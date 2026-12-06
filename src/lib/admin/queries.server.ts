import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Paid orders whose items are not yet in a supplier batch, aggregated per SKU (dashboard + batches). */
export async function unbatchedPaidItems() {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("orders")
    .select("id, number, created_at, order_items(id, sku, name_snapshot, qty, supplier_batch_items(id))")
    .eq("status", "paid")
    .order("created_at");
  const orders = (data ?? []).map((o) => ({
    ...o,
    items: o.order_items.filter((i) => {
      const link = i.supplier_batch_items as unknown;
      return Array.isArray(link) ? link.length === 0 : !link;
    }),
  }));
  return orders.filter((o) => o.items.length);
}

export function sumBySku(items: { sku: string; name_snapshot: string; qty: number }[]) {
  const map = new Map<string, { sku: string; name: string; qty: number }>();
  for (const i of items) {
    const cur = map.get(i.sku) ?? { sku: i.sku, name: i.name_snapshot, qty: 0 };
    cur.qty += i.qty;
    map.set(i.sku, cur);
  }
  return [...map.values()].sort((a, b) => a.sku.localeCompare(b.sku));
}
