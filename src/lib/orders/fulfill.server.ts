import "server-only";
import { revalidateTag } from "next/cache";
import { CATALOG_CACHE_TAG } from "@/lib/catalog/queries";
import { composeCustomerEmail, type OrderWithItems } from "@/lib/email/order-emails";
import { sendEmail } from "@/lib/email/send";
import { fakturowniaFromEnv } from "@/lib/invoices/fakturownia";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadOrder } from "./load.server";
import { notifyAdmin } from "./notify.server";
import { loadAllSettings } from "./settings.server";

export function isInvoicingEnabled() {
  return process.env.INVOICING_ENABLED?.trim().toLowerCase() === "true";
}

/**
 * Marks an order as paid (idempotent). Orders with verification flags go to verification_hold.
 * Sends the customer and admin e-mails and issues the invoice when enabled.
 */
export async function markOrderPaid(orderId: string, opts: { paymentIntentId?: string | null; note: string }) {
  const supabase = createAdminClient();
  // Atomic transition: only the first caller flips pending → paid.
  const { data: updated, error } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
      paid_at: new Date().toISOString(),
      ...(opts.paymentIntentId ? { stripe_payment_intent_id: opts.paymentIntentId } : {}),
    })
    .eq("id", orderId)
    .neq("payment_status", "paid")
    .select("id, flags")
    .maybeSingle();
  if (error) throw new Error(`markOrderPaid: ${error.message}`);
  if (!updated) return { alreadyPaid: true as const };

  const held = Array.isArray(updated.flags) && updated.flags.length > 0;
  const { error: statusError } = await supabase.rpc("set_order_status", {
    p_order_id: orderId,
    p_status: held ? "verification_hold" : "paid",
    p_note: opts.note,
    p_customer_notified: true,
  });
  if (statusError) throw new Error(`set_order_status: ${statusError.message}`);
  await supabase.rpc("consume_order_stock", { p_order_id: orderId });
  // The storefront shows units in stock, so cached catalog data must refresh after a sale.
  // Never let a cache refresh problem stop the e-mails and the invoice below.
  try {
    revalidateTag(CATALOG_CACHE_TAG, "max");
  } catch (e) {
    console.error("revalidate catalog after payment failed", e);
  }

  const order = await loadOrder({ id: orderId });
  if (!order) return { alreadyPaid: false as const };
  const { public: settings, private: privateSettings } = await loadAllSettings();

  const mail = await composeCustomerEmail(held ? "verification_hold" : "payment_confirmed", order, settings.company);
  await sendEmail({ to: order.email, ...mail, idempotencyKey: `payment-confirmed/${order.id}` });
  await notifyAdmin("new_order", order, settings, privateSettings);
  if (held) await notifyAdmin("verification", order, settings, privateSettings);
  else await issueInvoice(order);

  return { alreadyPaid: false as const, held };
}

/** Creates the VAT invoice via the provider. Errors are stored on the order for a retry from the admin panel. */
export async function issueInvoice(order: OrderWithItems) {
  if (!isInvoicingEnabled() || order.invoice_number) return;
  const provider = fakturowniaFromEnv();
  const supabase = createAdminClient();
  if (!provider) {
    await supabase.from("orders").update({ invoice_error: "Invoicing enabled but provider not configured" }).eq("id", order.id);
    return;
  }
  try {
    const { public: settings } = await loadAllSettings();
    const invoice = await provider.createInvoice(order, settings.company);
    await supabase
      .from("orders")
      .update({ invoice_number: invoice.number, invoice_url: invoice.url, invoice_error: null })
      .eq("id", order.id);
  } catch (error) {
    const message = (error as Error).message;
    console.error(`[invoice] ${order.number}: ${message}`);
    await supabase.from("orders").update({ invoice_error: message.slice(0, 500) }).eq("id", order.id);
    await supabase.from("audit_log").insert({
      action: "invoice_failed",
      entity_type: "order",
      entity_id: order.id,
      details: { message: message.slice(0, 500) },
    });
  }
}

export async function markPaymentFailed(orderId: string, note: string) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("orders")
    .update({ payment_status: "failed" })
    .eq("id", orderId)
    .eq("payment_status", "pending")
    .select("id")
    .maybeSingle();
  if (!data) return;
  await supabase.rpc("set_order_status", { p_order_id: orderId, p_status: "cancelled", p_note: note, p_customer_notified: true });
  const order = await loadOrder({ id: orderId });
  if (!order) return;
  const { public: settings } = await loadAllSettings();
  const mail = await composeCustomerEmail("payment_failed", order, settings.company);
  await sendEmail({ to: order.email, ...mail, idempotencyKey: `payment-failed/${order.id}` });
}

/** Checkout Session expired without payment: the order is cancelled (no e-mail). */
export async function markCheckoutExpired(orderId: string) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("orders")
    .update({ payment_status: "expired" })
    .eq("id", orderId)
    .eq("payment_status", "pending")
    .select("id")
    .maybeSingle();
  if (data) {
    await supabase.rpc("set_order_status", {
      p_order_id: orderId,
      p_status: "cancelled",
      p_note: "Stripe Checkout Session expired",
    });
  }
}

/** Mirrors refunds made in Stripe (from the admin panel or the Stripe dashboard). */
export async function applyRefund(paymentIntentId: string, amountRefunded: number) {
  const order = await loadOrder({ paymentIntentId });
  if (!order) return;
  const full = amountRefunded >= order.total_gross;
  const supabase = createAdminClient();
  await supabase
    .from("orders")
    .update({ amount_refunded: amountRefunded, payment_status: full ? "refunded" : "partially_refunded" })
    .eq("id", order.id);
  if (full && order.status !== "refunded") {
    await supabase.rpc("set_order_status", { p_order_id: order.id, p_status: "refunded", p_note: "Stripe refund" });
  }
}
