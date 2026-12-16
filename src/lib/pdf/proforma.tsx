import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { AppLocale } from "@/i18n/routing";
import type { CompanySettings } from "@/lib/settings/schema";
import type { BankAccount, OrderWithItems } from "@/lib/email/order-emails";
import { proformaTranslator } from "@/lib/email/translator";
import { pdfLocale } from "./locale";

// IBM Plex Sans (OFL) with Latin Extended and Cyrillic – vendored in src/lib/pdf/fonts.
const fontDir = path.join(process.cwd(), "src", "lib", "pdf", "fonts");
/** Brand logo (opaque, dark background) – cut from the owner's TMFiber_LOGO.jpg. */
const LOGO_PATH = path.join(process.cwd(), "src", "lib", "pdf", "assets", "tmfiber-logo.png");
let logo: { data: Buffer; format: "png" } | null = null;
const brandLogo = () => (logo ??= { data: readFileSync(LOGO_PATH), format: "png" });
let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  Font.register({
    family: "Plex",
    fonts: [
      { src: path.join(fontDir, "IBMPlexSans-Regular.woff"), fontWeight: 400 },
      { src: path.join(fontDir, "IBMPlexSans-SemiBold.woff"), fontWeight: 600 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

const s = StyleSheet.create({
  page: { fontFamily: "Plex", fontSize: 9, color: "#1E2224", padding: 36, lineHeight: 1.4 },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 18 },
  logo: { width: 150, height: 60, borderRadius: 3 },
  title: { fontSize: 14, fontWeight: 600, textAlign: "right", lineHeight: 1.3, marginBottom: 4 },
  meta: { textAlign: "right", color: "#4A5054" },
  parties: { flexDirection: "row", gap: 24, marginBottom: 16 },
  party: { flex: 1, borderWidth: 1, borderColor: "#D9D4C7", borderRadius: 3, padding: 8 },
  label: { fontSize: 7, textTransform: "uppercase", letterSpacing: 0.8, color: "#4A5054", marginBottom: 3 },
  table: { borderWidth: 1, borderColor: "#D9D4C7", borderRadius: 3 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#D9D4C7" },
  th: { padding: 5, fontWeight: 600, backgroundColor: "#F4F1EA" },
  td: { padding: 5 },
  num: { textAlign: "right" },
  totals: { marginTop: 10, alignSelf: "flex-end", width: 240 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  toPay: { fontSize: 12, fontWeight: 600, borderTopWidth: 1, borderColor: "#1E2224", paddingTop: 4, marginTop: 4 },
  box: { marginTop: 16, borderWidth: 1, borderColor: "#D9D4C7", borderRadius: 3, padding: 8 },
  note: { marginTop: 14, color: "#4A5054" },
});

const cols = { name: "38%", qty: "8%", unit: "13%", net: "14%", vat: "9%", gross: "18%" };

export type ProformaInput = {
  order: OrderWithItems;
  company: CompanySettings;
  bankAccount: BankAccount | null;
};

export function proformaNumber(orderNumber: string) {
  return `PRO/${orderNumber}`;
}

export async function renderProformaPdf({ order, company, bankAccount }: ProformaInput): Promise<Buffer> {
  registerFonts();
  const locale = pdfLocale(order.locale as AppLocale);
  const t = await proformaTranslator(locale);
  const money = (minor: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: order.currency }).format(minor / 100);
  const date = (iso: string | null) =>
    iso ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Europe/Warsaw" }).format(new Date(iso)) : "—";
  const pending = t("pending");
  const billing = order.billing_address as Record<string, string>;
  const rateLabel = (rate: number) =>
    order.vat_scheme === "eu_reverse_charge" ? "np" : order.vat_scheme === "export_zero" ? "0%" : `${rate}%`;
  const vatRate = Number(order.order_items[0]?.vat_rate ?? 0);
  const shippingVat = order.vat_total - order.order_items.reduce((sum, i) => sum + i.line_vat, 0);
  const a = company.address;

  const doc = (
    <Document title={`${t("title")} ${proformaNumber(order.number)}`} author={company.legal_name ?? company.brand_name}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          <Image src={brandLogo()} style={s.logo} />
          <View>
            <Text style={s.title}>{t("title")}</Text>
            <Text style={s.meta}>
              {t("number")}: {proformaNumber(order.number)}
            </Text>
            <Text style={s.meta}>
              {t("orderNumber")}: {order.number}
            </Text>
            <Text style={s.meta}>
              {t("issueDate")}: {date(order.created_at)}
            </Text>
            <Text style={s.meta}>
              {t("dueDate")}: {order.payment_due_date ? date(`${order.payment_due_date}T12:00:00Z`) : "—"}
            </Text>
          </View>
        </View>

        <View style={s.parties}>
          <View style={s.party}>
            <Text style={s.label}>{t("seller")}</Text>
            <Text>{company.legal_name ?? pending}</Text>
            <Text>{a ? `${a.street}, ${a.postal_code} ${a.city}, ${a.country}` : pending}</Text>
            <Text>
              {t("vatId")}: {company.vat_id ?? pending}
            </Text>
            {company.email ? <Text>{company.email}</Text> : null}
          </View>
          <View style={s.party}>
            <Text style={s.label}>{t("buyer")}</Text>
            <Text>{order.company_name || billing.fullName}</Text>
            {order.company_name ? <Text>{billing.fullName}</Text> : null}
            <Text>
              {billing.street}, {billing.postalCode} {billing.city}, {billing.country}
            </Text>
            {order.vat_id ? (
              <Text>
                {t("vatId")}: {order.vat_id}
              </Text>
            ) : null}
            <Text>{order.email}</Text>
          </View>
        </View>

        <View style={s.table}>
          <View style={s.row}>
            <Text style={[s.th, { width: cols.name }]}>{t("item")}</Text>
            <Text style={[s.th, s.num, { width: cols.qty }]}>{t("qty")}</Text>
            <Text style={[s.th, s.num, { width: cols.unit }]}>{t("unitNet")}</Text>
            <Text style={[s.th, s.num, { width: cols.net }]}>{t("net")}</Text>
            <Text style={[s.th, s.num, { width: cols.vat }]}>{t("vatRate")}</Text>
            <Text style={[s.th, s.num, { width: cols.gross }]}>{t("gross")}</Text>
          </View>
          {order.order_items.map((item) => (
            <View style={s.row} key={item.id} wrap={false}>
              <Text style={[s.td, { width: cols.name }]}>
                {item.name_snapshot} ({item.sku})
              </Text>
              <Text style={[s.td, s.num, { width: cols.qty }]}>{item.qty}</Text>
              <Text style={[s.td, s.num, { width: cols.unit }]}>{money(item.unit_net)}</Text>
              <Text style={[s.td, s.num, { width: cols.net }]}>{money(item.line_net)}</Text>
              <Text style={[s.td, s.num, { width: cols.vat }]}>{rateLabel(Number(item.vat_rate))}</Text>
              <Text style={[s.td, s.num, { width: cols.gross }]}>{money(item.line_gross)}</Text>
            </View>
          ))}
          {order.shipping_net > 0 ? (
            <View style={s.row}>
              <Text style={[s.td, { width: cols.name }]}>{t("shipping")}</Text>
              <Text style={[s.td, s.num, { width: cols.qty }]}>1</Text>
              <Text style={[s.td, s.num, { width: cols.unit }]}>{money(order.shipping_net)}</Text>
              <Text style={[s.td, s.num, { width: cols.net }]}>{money(order.shipping_net)}</Text>
              <Text style={[s.td, s.num, { width: cols.vat }]}>{rateLabel(vatRate)}</Text>
              <Text style={[s.td, s.num, { width: cols.gross }]}>{money(order.shipping_net + shippingVat)}</Text>
            </View>
          ) : null}
        </View>

        <View style={s.totals}>
          <View style={s.totalRow}>
            <Text>{t("net")}</Text>
            <Text>{money(order.subtotal_net + order.shipping_net)}</Text>
          </View>
          <View style={s.totalRow}>
            <Text>{t("vatAmount")}</Text>
            <Text>{money(order.vat_total)}</Text>
          </View>
          <View style={[s.totalRow, s.toPay]}>
            <Text>{t("toPay")}</Text>
            <Text>{money(order.total_gross)}</Text>
          </View>
        </View>

        {order.vat_scheme === "eu_reverse_charge" ? <Text style={s.note}>{t("reverseCharge")}</Text> : null}
        {order.vat_scheme === "export_zero" ? <Text style={s.note}>{t("exportZero")}</Text> : null}

        <View style={s.box}>
          <Text style={s.label}>{t("paymentDetails")}</Text>
          {bankAccount ? (
            <>
              <Text>{bankAccount.holder}</Text>
              <Text>IBAN: {bankAccount.iban}</Text>
              {bankAccount.bank_name ? <Text>{bankAccount.bank_name}</Text> : null}
              {bankAccount.swift ? <Text>SWIFT/BIC: {bankAccount.swift}</Text> : null}
            </>
          ) : (
            <Text>{pending}</Text>
          )}
          <Text>
            {t("transferTitle")}: {order.number}
          </Text>
        </View>

        <Text style={s.note}>{t("notInvoice")}</Text>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
