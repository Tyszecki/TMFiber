import "server-only";
import { render, toPlainText } from "react-email";
import { getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/brand";
import type { CompanySettings } from "@/lib/settings/schema";
import type { Tables } from "@/lib/supabase/database.types";
import { CustomerOrderEmail, DetailsTable, money, OrderSummary, type SummaryLabels } from "@/emails/order-emails";
import { EmailLayout, P } from "@/emails/layout";
import type { CompanyFooterData, EmailLinks, OrderEmailData } from "@/emails/types";
import { adminEmailTranslator, emailTranslator } from "./translator";

export type OrderWithItems = Tables<"orders"> & { order_items: Tables<"order_items">[] };
export type BankAccount = { holder: string; iban: string; bank_name?: string; swift?: string };
export type RenderedEmail = { subject: string; html: string; text: string };

export function orderEmailData(order: OrderWithItems, brand: string): OrderEmailData {
  return {
    locale: order.locale as AppLocale,
    brand,
    number: order.number,
    createdAt: order.created_at,
    currency: order.currency,
    customerType: order.customer_type,
    vatScheme: order.vat_scheme,
    vatRate: Number(order.order_items[0]?.vat_rate ?? 0),
    lines: order.order_items.map((i) => ({ name: i.name_snapshot, sku: i.sku, qty: i.qty, lineNet: i.line_net, lineGross: i.line_gross })),
    subtotalNet: order.subtotal_net,
    shippingNet: order.shipping_net,
    vatTotal: order.vat_total,
    totalGross: order.total_gross,
    shipFrom: order.estimated_ship_from,
    shipTo: order.estimated_ship_to,
  };
}

export function companyFooter(company: CompanySettings): CompanyFooterData {
  const a = company.address;
  return {
    legalName: company.legal_name,
    address: a ? `${a.street}, ${a.postal_code} ${a.city}` : null,
    vatId: company.vat_id,
    email: company.email,
    phones: company.phones,
  };
}

export function emailLinks(locale: AppLocale): EmailLinks {
  return {
    site: `${SITE_URL}/${locale}`,
    withdrawal: SITE_URL + getPathname({ locale, href: "/withdrawal" }),
  };
}

function formatDate(locale: string, iso: string | null) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso.slice(0, 10)}T12:00:00Z`),
  );
}

async function finish(subject: string, element: React.ReactElement): Promise<RenderedEmail> {
  const html = await render(element);
  return { subject, html, text: toPlainText(html) };
}

export type CustomerEmailKind = "order_placed_bank" | "payment_confirmed" | "verification_hold" | "payment_failed";

export async function composeCustomerEmail(
  kind: CustomerEmailKind,
  order: OrderWithItems,
  company: CompanySettings,
  extras: { bankAccount?: BankAccount | null } = {},
): Promise<RenderedEmail> {
  const locale = order.locale as AppLocale;
  const t = await emailTranslator(locale);
  const data = orderEmailData(order, company.brand_name);
  const m = (v: number) => money(locale, order.currency, v);
  const rate = new Intl.NumberFormat(locale).format(data.vatRate);

  const summary: SummaryLabels = {
    title: t("summary.title"),
    orderNumber: t("orderNumber"),
    product: t("summary.product"),
    qty: t("summary.qty"),
    amount: t("summary.amount"),
    subtotal: t("summary.subtotal"),
    shipping: t("summary.shipping"),
    vat: t("summary.vat", { rate }),
    total: t("summary.total"),
    note:
      order.vat_scheme === "eu_reverse_charge"
        ? t("summary.reverseCharge")
        : order.vat_scheme === "export_zero"
          ? t("summary.exportZero")
          : null,
  };
  const ship =
    data.shipFrom && data.shipTo
      ? t("shipEstimate", { from: formatDate(locale, data.shipFrom), to: formatDate(locale, data.shipTo) })
      : null;
  const common = {
    order: data,
    company: companyFooter(company),
    links: emailLinks(locale),
    layoutLabels: {
      seller: t("footerSeller"),
      automatic: t("footerAutomatic", { brand: company.brand_name }),
      withdraw: t("withdraw"),
      withdrawInfo: t("withdrawInfo"),
    },
    greeting: t("greeting"),
    summary,
    closing: { signature: t("signature"), team: t("team", { brand: company.brand_name }), questions: t("questions") },
  };
  const n = { number: order.number };

  switch (kind) {
    case "order_placed_bank": {
      const acc = extras.bankAccount;
      const rows: [string, string][] = acc
        ? [
            [t("orderPlacedBank.holder"), acc.holder],
            [t("orderPlacedBank.iban"), acc.iban],
            ...(acc.bank_name ? ([[t("orderPlacedBank.bank"), acc.bank_name]] as [string, string][]) : []),
            ...(acc.swift ? ([[t("orderPlacedBank.swift"), acc.swift]] as [string, string][]) : []),
            [t("orderPlacedBank.transferTitle"), order.number],
          ]
        : [[t("orderPlacedBank.transferTitle"), order.number]];
      return finish(
        t("orderPlacedBank.subject", n),
        <CustomerOrderEmail
          {...common}
          preview={t("orderPlacedBank.preview", n)}
          paragraphs={[
            t("orderPlacedBank.intro"),
            t("orderPlacedBank.payInstructions", {
              amount: m(order.total_gross),
              date: formatDate(locale, order.payment_due_date),
            }),
          ]}
          extra={
            <>
              <DetailsTable rows={rows} />
              {acc ? null : <P>{t("orderPlacedBank.accountPending")}</P>}
              <P>{t("orderPlacedBank.afterPayment")}</P>
            </>
          }
        />,
      );
    }
    case "payment_confirmed":
      return finish(
        t("paymentConfirmed.subject", n),
        <CustomerOrderEmail
          {...common}
          preview={t("paymentConfirmed.preview", n)}
          paragraphs={[t("paymentConfirmed.intro"), ...(ship ? [ship] : []), t("paymentConfirmed.nextSteps")]}
        />,
      );
    case "verification_hold":
      return finish(
        t("verificationHold.subject", n),
        <CustomerOrderEmail
          {...common}
          preview={t("verificationHold.preview", n)}
          paragraphs={[t("verificationHold.intro"), t("verificationHold.body")]}
        />,
      );
    case "payment_failed":
      return finish(
        t("paymentFailed.subject", n),
        <CustomerOrderEmail
          {...common}
          summary={null}
          layoutLabels={{ seller: common.layoutLabels.seller, automatic: common.layoutLabels.automatic }}
          preview={t("paymentFailed.preview", n)}
          paragraphs={[t("paymentFailed.intro"), t("paymentFailed.body")]}
        />,
      );
  }
}

type Flag = { code: string; detail?: string };

export async function composeAdminEmail(
  kind: "new_order" | "verification",
  order: OrderWithItems,
  company: CompanySettings,
): Promise<RenderedEmail> {
  const t = await adminEmailTranslator();
  const data = orderEmailData(order, company.brand_name);
  const total = money("pl", order.currency, order.total_gross);
  const flags = (Array.isArray(order.flags) ? order.flags : []) as Flag[];
  const flagText = (f: Flag) => {
    const key = `flags.${f.code}` as Parameters<typeof t>[0];
    const label = t.has(key) ? t(key) : f.code;
    return f.detail ? `${label} (${f.detail})` : label;
  };
  const rows: [string, string][] = [
    [t("customer"), `${order.company_name ?? ""} ${order.email} – ${t(`customerType.${order.customer_type}`)}`.trim()],
    [t("country"), order.shipping_country],
    [t("total"), total],
    [t("vatScheme"), order.vat_scheme],
  ];
  const summaryLabels: SummaryLabels = {
    title: "",
    orderNumber: order.number,
    product: "",
    qty: "",
    amount: "",
    subtotal: t("summary.net"),
    shipping: t("summary.shipping"),
    vat: t("summary.vat"),
    total: t("summary.total"),
    note: null,
  };
  const layout = (subject: string, body: React.ReactNode) =>
    finish(
      subject,
      <EmailLayout
        lang="pl"
        preview={subject}
        brand={company.brand_name}
        company={companyFooter(company)}
        links={{ site: `${SITE_URL}/pl`, withdrawal: `${SITE_URL}/pl` }}
        labels={{ seller: t("seller"), automatic: subject }}
      >
        {body}
        <DetailsTable rows={rows} />
        <OrderSummary order={{ ...data, locale: "pl" }} labels={summaryLabels} />
      </EmailLayout>,
    );

  if (kind === "verification") {
    return layout(
      t("verification.subject", { number: order.number }),
      <>
        <P>{t("verification.intro")}</P>
        <ul>
          {flags.map((f) => (
            <li key={f.code}>{flagText(f)}</li>
          ))}
        </ul>
      </>,
    );
  }
  return layout(
    t("newOrder.subject", { number: order.number, total }),
    <>
      <P>{t("newOrder.intro")}</P>
      <P>{order.payment_status === "paid" ? t("newOrder.paid") : t("newOrder.awaitingTransfer")}</P>
    </>,
  );
}
