"use server";

import { z } from "zod";
import { locales } from "@/i18n/routing";
import { quoteOrder, toQuoteView, type QuoteView } from "@/lib/checkout/quote.server";
import { cartLineSchema, checkoutSchema, countryCodeSchema, needsViesCheck } from "@/lib/checkout/schema";
import { placeOrder, type PlaceOrderResult } from "@/lib/orders/create.server";
import { visitorInPriceRegion } from "@/lib/geo/visitor.server";
import { getPublicSettings } from "@/lib/settings/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkVatNumber, normalizeVatId } from "@/lib/vies";

const quoteInput = z.object({
  locale: z.enum(locales),
  lines: z.array(cartLineSchema).max(50),
  customerType: z.enum(["consumer", "business"]),
  country: countryCodeSchema.nullable(),
  vatIdValid: z.boolean().nullable(),
});

/** Prices the cart on the server (prices, VAT, shipping, availability come from the database). */
export async function getQuoteAction(input: z.input<typeof quoteInput>): Promise<QuoteView | null> {
  const parsed = quoteInput.safeParse(input);
  if (!parsed.success) return null;
  const settings = await getPublicSettings();
  // Never price a cart for visitors outside the whitelisted countries.
  if (!(await visitorInPriceRegion(settings))) return null;
  const quote = await quoteOrder(parsed.data, settings);
  return toQuoteView(quote, parsed.data, settings);
}

const vatInput = z.object({ country: countryCodeSchema, vatId: z.string().trim().min(2).max(32) });

export type VatCheckView = { status: "valid" | "invalid" | "unavailable" | "not_applicable"; name: string | null };

/** VIES check for the checkout form (shown to the customer; the server re-checks when ordering). */
export async function verifyVatAction(input: z.input<typeof vatInput>): Promise<VatCheckView> {
  const parsed = vatInput.safeParse(input);
  if (!parsed.success) return { status: "invalid", name: null };
  if (!needsViesCheck("business", parsed.data.country)) return { status: "not_applicable", name: null };
  const settings = await getPublicSettings();
  const requester = settings.company.vat_id ? normalizeVatId("PL", settings.company.vat_id) : null;
  const result = await checkVatNumber(parsed.data.country, parsed.data.vatId, { requester });
  return { status: result.status, name: result.status === "valid" ? result.name : null };
}

export type PlaceOrderActionResult =
  | PlaceOrderResult
  | { ok: false; error: "validation"; fieldErrors: Record<string, string> };

/** "Zamawiam z obowiązkiem zapłaty": validates (Zod), stores the order and returns where to go next. */
export async function placeOrderAction(raw: unknown): Promise<PlaceOrderActionResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: "validation", fieldErrors };
  }
  if (!(await visitorInPriceRegion(await getPublicSettings()))) return { ok: false, error: "country_not_allowed" };
  let userId: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  } catch {
    userId = null;
  }
  return placeOrder(parsed.data, { userId });
}
