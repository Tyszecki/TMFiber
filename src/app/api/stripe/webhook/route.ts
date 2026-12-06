import type Stripe from "stripe";
import { claimEvent, handleStripeEvent, HANDLED_EVENTS, markEventProcessed } from "@/lib/orders/stripe-webhook.server";
import { getStripe } from "@/lib/stripe";

/** Stripe webhook: verifies the signature on the raw body, then processes each event once. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (!HANDLED_EVENTS.has(event.type)) return Response.json({ received: true, ignored: true });

  try {
    if (!(await claimEvent(event))) return Response.json({ received: true, duplicate: true });
    await handleStripeEvent(event);
    await markEventProcessed(event.id);
    return Response.json({ received: true });
  } catch (error) {
    console.error(`[stripe] ${event.type} ${event.id} failed:`, (error as Error).message);
    // 500 → Stripe retries later; the event stays unprocessed.
    return new Response("Processing failed", { status: 500 });
  }
}
