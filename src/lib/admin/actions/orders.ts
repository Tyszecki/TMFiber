"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin, audit } from "@/lib/admin/guard.server";
import { issueInvoice, markOrderPaid } from "@/lib/orders/fulfill.server";
import { loadOrder } from "@/lib/orders/load.server";
import { sendStatusEmail } from "@/lib/orders/status-email.server";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";

export type ActionState = { status: "idle" | "ok" | "error"; message?: string };

const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};

const orderStatus = z.enum(Constants.public.Enums.order_status);

function done(path: string): ActionState {
  revalidatePath(path, "page");
  return { status: "ok" };
}

/** Change status (history via set_order_status) and optionally e-mail the customer. */
export async function changeOrderStatusAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), status: orderStatus, note: z.string().max(1000), notify: z.boolean() })
    .safeParse({ id: field(form, "id"), status: field(form, "status"), note: field(form, "note"), notify: form.get("notify") === "on" });
  if (!parsed.success) return { status: "error", message: "invalid" };
  const { id, status, note, notify } = parsed.data;
  const supabase = createAdminClient();

  const timestamps: { shipped_at?: string; delivered_at?: string } = {};
  if (status === "shipped") timestamps.shipped_at = new Date().toISOString();
  if (status === "delivered") timestamps.delivered_at = new Date().toISOString();
  if (Object.keys(timestamps).length) await supabase.from("orders").update(timestamps).eq("id", id);

  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: id,
    p_status: status,
    p_note: note || undefined,
    p_customer_notified: notify,
    p_actor_id: admin.id,
  });
  if (error) return { status: "error", message: error.message };
  if (notify) await sendStatusEmail(id, status);

  // Releasing a verified order: issue the invoice now (it was skipped while on hold).
  if (status === "paid") {
    const order = await loadOrder({ id });
    if (order?.payment_status === "paid") await issueInvoice(order);
  }
  await audit(admin.id, "order_status_changed", "order", id, { status, note, notify });
  return done(`/[locale]/admin/orders/${id}`);
}

export async function updateShipmentAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({
      id: z.uuid(),
      carrier: z.string().max(80),
      tracking_number: z.string().max(120),
      tracking_url: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
    })
    .safeParse({ id: field(form, "id"), carrier: field(form, "carrier"), tracking_number: field(form, "tracking_number"), tracking_url: field(form, "tracking_url") });
  if (!parsed.success) return { status: "error", message: "invalid" };
  const { id, ...data } = parsed.data;
  await createAdminClient()
    .from("orders")
    .update({ carrier: data.carrier || null, tracking_number: data.tracking_number || null, tracking_url: data.tracking_url || null })
    .eq("id", id);
  await audit(admin.id, "order_shipment_updated", "order", id, data);
  return done(`/[locale]/admin/orders/${id}`);
}

export async function saveAdminNotesAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const id = z.uuid().safeParse(field(form, "id"));
  if (!id.success) return { status: "error", message: "invalid" };
  await createAdminClient().from("orders").update({ admin_notes: field(form, "admin_notes").slice(0, 5000) || null }).eq("id", id.data);
  await audit(admin.id, "order_notes_updated", "order", id.data);
  return done(`/[locale]/admin/orders/${id.data}`);
}

/** Full or partial refund through Stripe; the webhook (charge.refunded) updates the order. */
export async function refundOrderAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), amount: z.string().regex(/^\d+([.,]\d{1,2})?$/).or(z.literal("")) })
    .safeParse({ id: field(form, "id"), amount: field(form, "amount") });
  if (!parsed.success) return { status: "error", message: "invalid_amount" };
  const order = await loadOrder({ id: parsed.data.id });
  if (!order?.stripe_payment_intent_id) return { status: "error", message: "no_payment" };
  const remaining = order.total_gross - order.amount_refunded;
  const amount = parsed.data.amount ? Math.round(Number(parsed.data.amount.replace(",", ".")) * 100) : remaining;
  if (amount <= 0 || amount > remaining) return { status: "error", message: "invalid_amount" };
  try {
    await getStripe().refunds.create(
      { payment_intent: order.stripe_payment_intent_id, amount, reason: "requested_by_customer", metadata: { order_id: order.id } },
      { idempotencyKey: `refund-${order.id}-${order.amount_refunded}-${amount}` },
    );
  } catch (error) {
    return { status: "error", message: (error as Error).message };
  }
  await audit(admin.id, "order_refunded", "order", order.id, { amount, currency: order.currency });
  return done(`/[locale]/admin/orders/${order.id}`);
}

/** Bank transfer received: same flow as a Stripe payment (status, stock, e-mails, invoice). */
export async function markTransferPaidAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const id = z.uuid().safeParse(field(form, "id"));
  if (!id.success) return { status: "error", message: "invalid" };
  await markOrderPaid(id.data, { note: "Przelew zaksięgowany (panel administratora)" });
  await audit(admin.id, "order_marked_paid", "order", id.data);
  return done(`/[locale]/admin/orders/${id.data}`);
}

/** Bank transfer refund (done manually in the bank): records it on the order. */
export async function markTransferRefundedAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const id = z.uuid().safeParse(field(form, "id"));
  if (!id.success) return { status: "error", message: "invalid" };
  const order = await loadOrder({ id: id.data });
  if (!order) return { status: "error", message: "invalid" };
  const supabase = createAdminClient();
  await supabase.from("orders").update({ payment_status: "refunded", amount_refunded: order.total_gross }).eq("id", order.id);
  await supabase.rpc("set_order_status", { p_order_id: order.id, p_status: "refunded", p_note: "Zwrot przelewem", p_actor_id: admin.id });
  await audit(admin.id, "order_transfer_refunded", "order", order.id);
  return done(`/[locale]/admin/orders/${order.id}`);
}

export async function retryInvoiceAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const id = z.uuid().safeParse(field(form, "id"));
  if (!id.success) return { status: "error", message: "invalid" };
  const order = await loadOrder({ id: id.data });
  if (!order || order.payment_status !== "paid") return { status: "error", message: "not_paid" };
  await issueInvoice(order);
  await audit(admin.id, "invoice_retried", "order", order.id);
  return done(`/[locale]/admin/orders/${order.id}`);
}
