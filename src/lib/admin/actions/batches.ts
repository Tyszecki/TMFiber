"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { assertAdmin, audit } from "@/lib/admin/guard.server";
import { sendStatusEmail } from "@/lib/orders/status-email.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";
import type { ActionState } from "./orders";

/** Creates a supplier batch from the selected paid orders (all their not-yet-batched items). */
export async function createBatchAction(form: FormData) {
  const admin = await assertAdmin();
  const orderIds = z.array(z.uuid()).min(1).max(500).safeParse(form.getAll("orderId"));
  if (!orderIds.success) return;
  const supabase = createAdminClient();
  const { data: items } = await supabase
    .from("order_items")
    .select("id, supplier_batch_items(id)")
    .in("order_id", orderIds.data);
  const free = (items ?? []).filter((i) => {
    const link = i.supplier_batch_items as unknown;
    return Array.isArray(link) ? link.length === 0 : !link;
  });
  if (!free.length) return;
  const { data: batch } = await supabase
    .from("supplier_batches")
    .insert({ notes: String(form.get("notes") ?? "").slice(0, 2000) || null, created_by: admin.id })
    .select("id, number")
    .single();
  if (!batch) return;
  await supabase.from("supplier_batch_items").insert(free.map((i) => ({ batch_id: batch.id, order_item_id: i.id })));
  await audit(admin.id, "batch_created", "supplier_batch", batch.id, { orders: orderIds.data.length, items: free.length });
  redirect({ href: { pathname: "/admin/batches/[id]", params: { id: batch.id } }, locale: "pl" });
}

export async function updateBatchAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(Constants.public.Enums.supplier_batch_status), notes: z.string().max(2000) })
    .safeParse({ id: form.get("id"), status: form.get("status"), notes: String(form.get("notes") ?? "") });
  if (!parsed.success) return { status: "error", message: "invalid" };
  const { id, status, notes } = parsed.data;
  await createAdminClient()
    .from("supplier_batches")
    .update({ status, notes: notes || null, ...(status === "ordered" ? { ordered_at: new Date().toISOString() } : {}) })
    .eq("id", id);
  await audit(admin.id, "batch_updated", "supplier_batch", id, { status });
  revalidatePath(`/[locale]/admin/batches/${id}`, "page");
  return { status: "ok" };
}

/** Sets the same status on every order in the batch (with customer e-mails when requested). */
export async function batchOrdersStatusAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(Constants.public.Enums.order_status), notify: z.boolean() })
    .safeParse({ id: form.get("id"), status: form.get("status"), notify: form.get("notify") === "on" });
  if (!parsed.success) return { status: "error", message: "invalid" };
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("supplier_batch_items")
    .select("order_items(order_id)")
    .eq("batch_id", parsed.data.id);
  const orderIds = [...new Set((data ?? []).map((r) => (r.order_items as unknown as { order_id: string }).order_id))];
  let changed = 0;
  for (const orderId of orderIds) {
    const { error } = await supabase.rpc("set_order_status", {
      p_order_id: orderId,
      p_status: parsed.data.status,
      p_note: `Partia u dostawcy`,
      p_customer_notified: parsed.data.notify,
      p_actor_id: admin.id,
    });
    if (error) continue;
    changed++;
    if (parsed.data.notify) await sendStatusEmail(orderId, parsed.data.status);
  }
  await audit(admin.id, "batch_orders_status", "supplier_batch", parsed.data.id, { status: parsed.data.status, changed });
  revalidatePath(`/[locale]/admin/batches/${parsed.data.id}`, "page");
  return { status: "ok", message: String(changed) };
}
