import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sumBySku } from "./queries.server";

export async function loadBatch(id: string) {
  const { data: batch } = await createAdminClient()
    .from("supplier_batches")
    .select("*, supplier_batch_items(order_items(id, sku, name_snapshot, qty, orders(id, number, status)))")
    .eq("id", id)
    .maybeSingle();
  if (!batch) return null;
  const items = batch.supplier_batch_items
    .map((r) => r.order_items as unknown as { id: string; sku: string; name_snapshot: string; qty: number; orders: { id: string; number: string; status: string } })
    .filter(Boolean);
  const orders = [...new Map(items.map((i) => [i.orders.id, i.orders])).values()];
  return { batch, items, orders, totals: sumBySku(items) };
}

/** CSV for the supplier: SKU, product, total quantity, notes. */
export function batchCsv(totals: { sku: string; name: string; qty: number }[], notes: string | null) {
  const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  const rows = [["SKU", "Product", "Quantity", "Notes"], ...totals.map((t, i) => [t.sku, t.name, t.qty, i === 0 ? notes ?? "" : ""])];
  return "﻿" + rows.map((r) => r.map(esc).join(";")).join("\r\n") + "\r\n";
}
