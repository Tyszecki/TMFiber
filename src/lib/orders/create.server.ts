import "server-only";
import { getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/brand";
import { computeOrderFlags, endUserStatementRequired } from "@/lib/checkout/flags";
import { quoteOrder } from "@/lib/checkout/quote.server";
import {
  hasEndUserStatement,
  needsViesCheck,
  shippingAddressOf,
  type CheckoutData,
} from "@/lib/checkout/schema";
import { shippableCountries } from "@/lib/countries";
import { orderShipWindow } from "@/lib/lead-time";
import { getStripe, isStripeConfigured, stripeLocale } from "@/lib/stripe";
import { isCheckoutBlocked } from "./go-live.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkVatNumber, normalizeVatId, type ViesResult } from "@/lib/vies";
import { loadOrder } from "./load.server";
import { sendOrderPlacedBankTransfer } from "./notify.server";
import { loadAllSettings } from "./settings.server";

export type PlaceOrderError =
  | "checkout_disabled"
  | "country_not_allowed"
  | "cart_problem"
  | "shipping_problem"
  | "end_user_required"
  | "payment_unavailable"
  | "server_error";

export type PlaceOrderResult =
  | { ok: true; redirectUrl: string; orderId: string }
  | { ok: false; error: PlaceOrderError; fieldErrors?: Record<string, string> };

function absolute(locale: AppLocale, href: Parameters<typeof getPathname>[0]["href"], query: Record<string, string>) {
  const url = new URL(SITE_URL + getPathname({ locale, href }));
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  return url.toString();
}

function addDaysIso(days: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(d);
}

/**
 * Places an order (section 6): validates against server data, prices it from the database,
 * stores it as awaiting_payment, then creates a Stripe Checkout Session or a proforma invoice.
 */
export async function placeOrder(data: CheckoutData, ctx: { userId: string | null }): Promise<PlaceOrderResult> {
  const { public: settings, private: privateSettings } = await loadAllSettings();
  const supabase = createAdminClient();

  // Go-live guard: the production shop only accepts orders once everything is configured.
  if (await isCheckoutBlocked()) return { ok: false, error: "checkout_disabled" };

  const shipping = shippingAddressOf(data);
  const allowed = shippableCountries(settings.allowedCountries);
  const fieldErrors: Record<string, string> = {};
  if (!allowed.includes(data.billing.country)) fieldErrors["billing.country"] = "country";
  if (!allowed.includes(shipping.country)) fieldErrors[data.shippingSameAsBilling ? "billing.country" : "shipping.country"] = "country";
  if (Object.keys(fieldErrors).length) return { ok: false, error: "country_not_allowed", fieldErrors };

  // VIES check on the server – the browser's result is never trusted.
  let vies: ViesResult | null = null;
  if (needsViesCheck(data.customerType, data.billing.country) && data.vatId) {
    const requester = settings.company.vat_id ? normalizeVatId("PL", settings.company.vat_id) : null;
    vies = await checkVatNumber(data.billing.country, data.vatId, { requester });
  }
  const viesStatus = vies?.status ?? null;

  const quote = await quoteOrder(
    {
      locale: data.locale,
      lines: data.lines,
      customerType: data.customerType,
      country: shipping.country,
      vatIdValid: viesStatus === "valid" ? true : viesStatus === "invalid" ? false : null,
    },
    settings,
  );
  if (quote.problems.some((p) => p.code.startsWith("shipping"))) return { ok: false, error: "shipping_problem" };
  if (quote.problems.length) return { ok: false, error: "cart_problem" };

  const threshold = settings.thresholds?.end_user_statement_net[quote.currency] ?? null;
  if (endUserStatementRequired(data.customerType, quote.subtotalNet, threshold) && !hasEndUserStatement(data)) {
    return { ok: false, error: "end_user_required", fieldErrors: { "endUser.name": "required" } };
  }

  const { count: previousOrders } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .ilike("email", data.email)
    .eq("payment_status", "paid");

  const flags = computeOrderFlags({
    customerType: data.customerType,
    billingCountry: data.billing.country,
    shippingCountry: shipping.country,
    shippingRegion: shipping.region,
    shippingCity: shipping.city,
    viesStatus,
    subtotalNet: quote.subtotalNet,
    endUserThresholdNet: threshold,
    hasEndUserStatement: hasEndUserStatement(data),
    totalQty: quote.totalQty,
    isNewCustomer: (previousOrders ?? 0) === 0,
    newCustomerMaxQty: settings.thresholds?.new_customer_max_qty ?? null,
  }).map((f) => ({ ...f, at: new Date().toISOString() }));

  if (data.paymentMethod === "stripe" && !isStripeConfigured()) return { ok: false, error: "payment_unavailable" };

  const now = new Date().toISOString();
  const shipWindow = orderShipWindow(new Date(), quote.lines);
  const termsVersion = settings.legal.terms_version;

  const { data: order, error: insertError } = await supabase
    .from("orders")
    .insert({
      user_id: ctx.userId,
      email: data.email,
      phone: data.phone,
      locale: data.locale,
      customer_type: data.customerType,
      company_name: data.customerType === "business" ? data.companyName : null,
      vat_id: data.customerType === "business" ? data.vatId : null,
      vat_id_valid: viesStatus === "valid" ? true : viesStatus === "invalid" ? false : null,
      vies_request_id: vies?.status === "valid" ? vies.requestIdentifier : null,
      billing_address: data.billing,
      shipping_address: shipping,
      shipping_country: shipping.country,
      shipping_zone: quote.shipping?.status === "ok" ? quote.shipping.zone : null,
      currency: quote.currency,
      subtotal_net: quote.subtotalNet,
      shipping_net: quote.shippingNet,
      vat_total: quote.vatTotal,
      total_gross: quote.totalGross,
      vat_scheme: quote.vat.scheme,
      payment_method: data.paymentMethod,
      estimated_ship_from: shipWindow?.from ?? null,
      estimated_ship_to: shipWindow?.to ?? null,
      payment_due_date: data.paymentMethod === "bank_transfer" ? addDaysIso(7) : null,
      end_user_statement: data.customerType === "business" && hasEndUserStatement(data) ? data.endUser : null,
      terms_version: termsVersion,
      consents: {
        terms_and_privacy: { accepted: true, version: termsVersion, at: now },
        no_reexport_ru_by: { accepted: true, at: now },
        ...(data.customerType === "business" ? { business_purpose: { accepted: true, at: now } } : {}),
      },
      flags,
    })
    .select("id, number")
    .single();
  if (insertError || !order) {
    console.error("[checkout] order insert failed", insertError?.message);
    return { ok: false, error: "server_error" };
  }

  const { error: itemsError } = await supabase.from("order_items").insert(
    quote.lines.map((l) => ({
      order_id: order.id,
      product_id: l.productId,
      sku: l.sku,
      name_snapshot: l.name,
      qty: l.qty,
      unit_net: l.unitNet,
      vat_rate: l.vatRate,
      line_net: l.lineNet,
      line_vat: l.lineVat,
      line_gross: l.lineGross,
    })),
  );
  if (itemsError) {
    console.error("[checkout] order items insert failed", itemsError.message);
    await supabase.from("orders").delete().eq("id", order.id);
    return { ok: false, error: "server_error" };
  }

  const successUrl = absolute(data.locale, "/checkout/success", { order: order.id });

  if (data.paymentMethod === "bank_transfer") {
    const full = await loadOrder({ id: order.id });
    if (full) await sendOrderPlacedBankTransfer(full, settings, privateSettings);
    return { ok: true, orderId: order.id, redirectUrl: successUrl };
  }

  // Stripe Checkout: one line per order line (gross amounts, VAT already included).
  try {
    const currency = quote.currency.toLowerCase();
    const lineItems = quote.lines.map((l) => {
      const divisible = l.lineGross % l.qty === 0;
      return {
        quantity: divisible ? l.qty : 1,
        price_data: {
          currency,
          unit_amount: divisible ? l.lineGross / l.qty : l.lineGross,
          product_data: { name: divisible ? l.name : `${l.name} × ${l.qty}`, description: l.sku },
        },
      };
    });
    if (quote.shippingNet > 0) {
      const t = (await import(`../../../messages/${data.locale}.json`)).default as { Checkout: { shipping: string } };
      lineItems.push({
        quantity: 1,
        price_data: {
          currency,
          unit_amount: quote.shippingNet + quote.shippingVat,
          product_data: { name: t.Checkout.shipping, description: quote.shipping?.status === "ok" ? quote.shipping.zone : "" },
        },
      });
    }
    const sum = lineItems.reduce((s, li) => s + li.quantity * li.price_data.unit_amount, 0);
    if (sum !== quote.totalGross) throw new Error(`Stripe total ${sum} != order total ${quote.totalGross}`);

    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        line_items: lineItems,
        customer_email: data.email,
        client_reference_id: order.id,
        locale: stripeLocale(data.locale),
        metadata: { order_id: order.id, order_number: order.number },
        payment_intent_data: { metadata: { order_id: order.id, order_number: order.number } },
        success_url: successUrl,
        cancel_url: absolute(data.locale, "/checkout/cancelled", { order: order.id }),
        expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
      },
      { idempotencyKey: `checkout-session-${order.id}` },
    );
    await supabase.from("orders").update({ stripe_checkout_session_id: session.id }).eq("id", order.id);
    if (!session.url) throw new Error("Stripe session without URL");
    return { ok: true, orderId: order.id, redirectUrl: session.url };
  } catch (error) {
    console.error("[checkout] Stripe session failed", (error as Error).message);
    await supabase.rpc("set_order_status", {
      p_order_id: order.id,
      p_status: "cancelled",
      p_note: "Stripe Checkout Session could not be created",
    });
    return { ok: false, error: "payment_unavailable" };
  }
}
