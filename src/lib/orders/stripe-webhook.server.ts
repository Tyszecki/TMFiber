import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { applyRefund, markCheckoutExpired, markOrderPaid, markPaymentFailed } from "./fulfill.server";
import { loadOrder } from "./load.server";

/**
 * Handled events (Stripe docs, 2026-12-06): checkout.session.completed (paid or, for delayed
 * methods such as SEPA Direct Debit, unpaid), checkout.session.async_payment_succeeded /
 * async_payment_failed, checkout.session.expired, charge.refunded.
 * BLIK and Przelewy24 confirm immediately (payment_status "paid" on completion).
 */
export const HANDLED_EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "charge.refunded",
]);

async function orderIdForSession(session: Stripe.Checkout.Session) {
  const fromMetadata = session.metadata?.order_id ?? session.client_reference_id;
  if (fromMetadata) return fromMetadata;
  return (await loadOrder({ sessionId: session.id }))?.id ?? null;
}

const paymentIntentId = (pi: string | Stripe.PaymentIntent | null) => (typeof pi === "string" ? pi : (pi?.id ?? null));

export async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const orderId = await orderIdForSession(session);
      if (!orderId) return;
      const pi = paymentIntentId(session.payment_intent);
      if (session.payment_status === "paid") {
        await markOrderPaid(orderId, { paymentIntentId: pi, note: "Stripe: checkout.session.completed" });
      } else if (pi) {
        // Delayed payment method: remember the PaymentIntent, wait for async_payment_succeeded.
        await createAdminClient().from("orders").update({ stripe_payment_intent_id: pi }).eq("id", orderId);
      }
      return;
    }
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      const orderId = await orderIdForSession(session);
      if (orderId) {
        await markOrderPaid(orderId, {
          paymentIntentId: paymentIntentId(session.payment_intent),
          note: "Stripe: async_payment_succeeded",
        });
      }
      return;
    }
    case "checkout.session.async_payment_failed": {
      const orderId = await orderIdForSession(event.data.object);
      if (orderId) await markPaymentFailed(orderId, "Stripe: async_payment_failed");
      return;
    }
    case "checkout.session.expired": {
      const orderId = await orderIdForSession(event.data.object);
      if (orderId) await markCheckoutExpired(orderId);
      return;
    }
    case "charge.refunded": {
      const charge = event.data.object;
      const pi = paymentIntentId(charge.payment_intent);
      if (pi) await applyRefund(pi, charge.amount_refunded);
      return;
    }
  }
}

/**
 * Idempotency via stripe_events: an event is processed at most once successfully.
 * Returns false when the event was already processed.
 */
export async function claimEvent(event: Stripe.Event): Promise<boolean> {
  const supabase = createAdminClient();
  await supabase.from("stripe_events").upsert({ id: event.id, type: event.type }, { onConflict: "id", ignoreDuplicates: true });
  const { data } = await supabase.from("stripe_events").select("processed_at").eq("id", event.id).single();
  return !data?.processed_at;
}

export async function markEventProcessed(eventId: string) {
  await createAdminClient().from("stripe_events").update({ processed_at: new Date().toISOString() }).eq("id", eventId);
}
