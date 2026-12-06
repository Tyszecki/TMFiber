import { getAvailability, type Availability, type LeadTimeDays } from "@/lib/lead-time";
import { vatFromNet, type Currency } from "@/lib/pricing/money";
import { pickTier, type PriceTier } from "@/lib/pricing/tiers";
import { quoteShipping, type ShippingQuote } from "@/lib/shipping/calculate";
import type { ShippingSettings } from "@/lib/settings/schema";
import type { VatDecision } from "@/lib/tax/vat-scheme";

/** Product data loaded from the database on the server (never from the browser). */
export type PricedProduct = {
  id: string;
  sku: string;
  name: string;
  weightKg: number | null;
  stockQty: number;
  allowPreorder: boolean;
  leadTimeOverride: LeadTimeDays | null;
  tiers: PriceTier[];
};

export type RequestedLine = { productId: string; qty: number };

export type QuoteLine = {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  unitNet: number;
  vatRate: number;
  lineNet: number;
  lineVat: number;
  lineGross: number;
  availability: Availability;
};

export type QuoteProblem =
  | { code: "product_unavailable"; productId: string }
  | { code: "price_missing"; productId: string }
  | { code: "out_of_stock"; productId: string }
  | { code: "shipping_not_configured" }
  | { code: "shipping_too_heavy" }
  | { code: "shipping_no_zone" }
  | { code: "empty_cart" };

export type OrderQuote = {
  currency: Currency;
  vat: VatDecision;
  lines: QuoteLine[];
  subtotalNet: number;
  linesVat: number;
  shipping: ShippingQuote | null;
  shippingNet: number;
  shippingVat: number;
  vatTotal: number;
  totalGross: number;
  totalWeightKg: number;
  totalQty: number;
  problems: QuoteProblem[];
};

/** Sums quantities per product (tiers depend on the total quantity of one product). */
export function mergeLines(lines: RequestedLine[]): RequestedLine[] {
  const map = new Map<string, number>();
  for (const l of lines) map.set(l.productId, (map.get(l.productId) ?? 0) + l.qty);
  return [...map].map(([productId, qty]) => ({ productId, qty }));
}

/**
 * Prices an order from server-side product data. VAT is computed per line (half up),
 * shipping uses the same VAT rate; total = sum of lines + shipping (net + VAT).
 * `shippingCountry` null = shipping not yet known (cart preview).
 */
export function calculateOrder(params: {
  requested: RequestedLine[];
  products: Map<string, PricedProduct>;
  currency: Currency;
  vat: VatDecision;
  defaultLeadTime: LeadTimeDays;
  shippingSettings: ShippingSettings | null;
  shippingCountry: string | null;
}): OrderQuote {
  const problems: QuoteProblem[] = [];
  const lines: QuoteLine[] = [];
  let totalWeightKg = 0;

  const requested = mergeLines(params.requested);
  if (!requested.length) problems.push({ code: "empty_cart" });

  for (const req of requested) {
    const product = params.products.get(req.productId);
    if (!product) {
      problems.push({ code: "product_unavailable", productId: req.productId });
      continue;
    }
    const tier = pickTier(product.tiers, req.qty);
    if (!tier) {
      problems.push({ code: "price_missing", productId: product.id });
      continue;
    }
    const availability = getAvailability(product, req.qty, params.defaultLeadTime);
    if (availability.kind === "unavailable") problems.push({ code: "out_of_stock", productId: product.id });

    const lineNet = tier.unitNet * req.qty;
    const lineVat = vatFromNet(lineNet, params.vat.rate);
    lines.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      qty: req.qty,
      unitNet: tier.unitNet,
      vatRate: params.vat.rate,
      lineNet,
      lineVat,
      lineGross: lineNet + lineVat,
      availability,
    });
    totalWeightKg += (product.weightKg ?? 0) * req.qty;
  }

  const subtotalNet = lines.reduce((s, l) => s + l.lineNet, 0);
  const linesVat = lines.reduce((s, l) => s + l.lineVat, 0);

  let shipping: ShippingQuote | null = null;
  let shippingNet = 0;
  if (params.shippingCountry) {
    shipping = quoteShipping(params.shippingSettings, params.shippingCountry, totalWeightKg, subtotalNet, params.currency);
    if (shipping.status === "ok") shippingNet = shipping.net;
    else if (shipping.status === "too_heavy") problems.push({ code: "shipping_too_heavy" });
    else if (shipping.status === "no_zone") problems.push({ code: "shipping_no_zone" });
    else problems.push({ code: "shipping_not_configured" });
  }
  const shippingVat = vatFromNet(shippingNet, params.vat.rate);
  const vatTotal = linesVat + shippingVat;

  return {
    currency: params.currency,
    vat: params.vat,
    lines,
    subtotalNet,
    linesVat,
    shipping,
    shippingNet,
    shippingVat,
    vatTotal,
    totalGross: subtotalNet + shippingNet + vatTotal,
    totalWeightKg: Math.round(totalWeightKg * 1000) / 1000,
    totalQty: lines.reduce((s, l) => s + l.qty, 0),
    problems,
  };
}
