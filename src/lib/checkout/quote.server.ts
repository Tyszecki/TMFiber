import "server-only";
import type { AppLocale } from "@/i18n/routing";
import { orderShipWindow } from "@/lib/lead-time";
import { currencyForCountry, defaultCurrencyForLocale } from "@/lib/pricing/money";
import type { PublicSettings } from "@/lib/settings/schema";
import { determineVatScheme } from "@/lib/tax/vat-scheme";
import { calculateOrder, type OrderQuote, type RequestedLine } from "./calculate";
import { endUserStatementRequired } from "./flags";
import { loadPricedProducts } from "./products.server";

export type QuoteRequest = {
  locale: AppLocale;
  lines: RequestedLine[];
  customerType: "consumer" | "business";
  /** Delivery country; null before the customer enters an address (cart preview). */
  country: string | null;
  vatIdValid: boolean | null;
};

/** Serializable quote for the browser (cart and checkout summary). */
export type QuoteView = Omit<OrderQuote, "shipping"> & {
  shippingStatus: "ok" | "free" | "not_configured" | "too_heavy" | "no_zone" | "unknown";
  shipWindow: { from: string; to: string } | null;
  endUserRequired: boolean;
};

export async function quoteOrder(req: QuoteRequest, settings: PublicSettings): Promise<OrderQuote> {
  const currency = req.country ? currencyForCountry(req.country) : defaultCurrencyForLocale(req.locale);
  const vat = determineVatScheme({
    // Before an address is known prices are shown with Polish VAT (sale from Poland).
    country: req.country ?? "PL",
    customerType: req.customerType,
    vatIdValid: req.vatIdValid,
    ossEnabled: settings.ossEnabled,
    domesticRate: settings.vat.domestic_rate,
    euStandardRates: settings.vat.standard_rates,
  });
  const products = await loadPricedProducts(
    req.lines.map((l) => l.productId),
    currency,
    req.locale,
    req.country,
  );
  return calculateOrder({
    requested: req.lines,
    products,
    currency,
    vat,
    defaultLeadTime: settings.leadTimeDays,
    shippingSettings: settings.shipping,
    shippingCountry: req.country,
  });
}

export function toQuoteView(quote: OrderQuote, req: QuoteRequest, settings: PublicSettings, now = new Date()): QuoteView {
  const { shipping, ...rest } = quote;
  const threshold = settings.thresholds?.end_user_statement_net[quote.currency] ?? null;
  return {
    ...rest,
    shippingStatus: !shipping
      ? "unknown"
      : shipping.status === "ok"
        ? shipping.free
          ? "free"
          : "ok"
        : shipping.status,
    shipWindow: orderShipWindow(now, quote.lines),
    endUserRequired: endUserStatementRequired(req.customerType, quote.subtotalNet, threshold),
  };
}
