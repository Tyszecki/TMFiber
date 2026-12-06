import type { OrderWithItems } from "@/lib/email/order-emails";
import type { CompanySettings } from "@/lib/settings/schema";
import { InvoiceError, type InvoiceProvider, type IssuedInvoice } from "./types";

/**
 * Fakturownia API (https://github.com/fakturownia/API, read 2026-12-06):
 *   POST https://{domain}.fakturownia.pl/invoices.json  body {"invoice": {...}}, header Authorization: Bearer TOKEN
 *   public PDF: https://{domain}.fakturownia.pl/invoice/{token}.pdf
 * Tax treatment per VAT scheme (TO VERIFY WITH THE ACCOUNTANT, see docs/TODO-wlasciciel.md):
 *   domestic / eu_consumer_pl_vat → kind "vat", tax = rate
 *   eu_consumer_oss               → kind "vat", tax = destination rate, use_oss = true
 *   eu_reverse_charge (goods)     → kind "wdt" (intra-EU supply), tax "0"
 *   export_zero                   → kind "export_products", tax "0"
 */
export function buildFakturowniaInvoice(order: OrderWithItems, company: CompanySettings, today: string) {
  const billing = order.billing_address as Record<string, string>;
  const scheme = order.vat_scheme;
  const zeroRated = scheme === "eu_reverse_charge" || scheme === "export_zero";
  const kind = scheme === "eu_reverse_charge" ? "wdt" : scheme === "export_zero" ? "export_products" : "vat";
  const rate = Number(order.order_items[0]?.vat_rate ?? 0);
  const tax = zeroRated ? "0" : rate;
  const business = order.customer_type === "business";
  const foreignEuBusiness = business && order.vat_scheme === "eu_reverse_charge";
  const major = (minor: number) => (minor / 100).toFixed(2);
  const paidDate = (order.paid_at ?? new Date().toISOString()).slice(0, 10);

  const positions = order.order_items.map((item) => ({
    name: `${item.name_snapshot} (${item.sku})`,
    quantity: item.qty,
    quantity_unit: "szt",
    price_net: major(item.unit_net),
    tax,
    total_price_gross: major(item.line_gross),
  }));
  if (order.shipping_net > 0) {
    const shippingVat = order.vat_total - order.order_items.reduce((s, i) => s + i.line_vat, 0);
    positions.push({
      name: "Transport",
      quantity: 1,
      quantity_unit: "usł.",
      price_net: major(order.shipping_net),
      tax,
      total_price_gross: major(order.shipping_net + shippingVat),
    });
  }

  return {
    invoice: {
      kind,
      number: null,
      issue_date: today,
      sell_date: paidDate,
      payment_to: today,
      status: "paid",
      paid: major(order.total_gross),
      payment_type: order.payment_method === "bank_transfer" ? "transfer" : "card",
      currency: order.currency,
      ...(order.currency !== "PLN" ? { exchange_currency: "PLN", exchange_kind: "nbp" } : {}),
      lang: order.locale === "pl" ? "pl" : "en",
      oid: order.number,
      seller_name: company.legal_name ?? company.brand_name,
      seller_tax_no: company.vat_id ?? undefined,
      buyer_company: business,
      buyer_name: order.company_name || billing.fullName,
      buyer_first_name: business ? undefined : billing.fullName,
      buyer_tax_no: order.vat_id || undefined,
      buyer_tax_no_kind: !order.vat_id ? "empty" : foreignEuBusiness ? "nip_ue" : "",
      buyer_street: billing.street,
      buyer_post_code: billing.postalCode,
      buyer_city: billing.city,
      buyer_country: billing.country,
      buyer_email: order.email,
      ...(scheme === "eu_consumer_oss" ? { use_oss: true } : {}),
      description: order.vat_scheme === "eu_reverse_charge" ? "Reverse charge" : undefined,
      positions,
    },
  };
}

export class FakturowniaProvider implements InvoiceProvider {
  readonly name = "fakturownia";

  constructor(
    private readonly domain: string,
    private readonly token: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async createInvoice(order: OrderWithItems, company: CompanySettings): Promise<IssuedInvoice> {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(new Date());
    const res = await this.fetchImpl(`https://${this.domain}.fakturownia.pl/invoices.json`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildFakturowniaInvoice(order, company, today)),
      signal: AbortSignal.timeout(20000),
    });
    const json = (await res.json().catch(() => null)) as { id?: number; number?: string; token?: string } | null;
    if (!res.ok || !json?.id || !json.number) {
      throw new InvoiceError(`Fakturownia HTTP ${res.status}`, json);
    }
    return {
      externalId: String(json.id),
      number: json.number,
      url: json.token ? `https://${this.domain}.fakturownia.pl/invoice/${json.token}.pdf` : null,
    };
  }
}

export function fakturowniaFromEnv(): FakturowniaProvider | null {
  const domain = process.env.FAKTUROWNIA_DOMAIN?.trim();
  const token = process.env.FAKTUROWNIA_API_TOKEN?.trim();
  return domain && token ? new FakturowniaProvider(domain, token) : null;
}
