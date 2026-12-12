import { Column, Row, Section, Text } from "react-email";
import type { ReactNode } from "react";
import { colors, EmailLayout, mono, P } from "./layout";
import type { CompanyFooterData, EmailLinks, OrderEmailData } from "./types";

/** Pre-translated labels passed into the templates (templates contain no hard-coded copy). */
export type SummaryLabels = {
  title: string;
  orderNumber: string;
  product: string;
  qty: string;
  amount: string;
  subtotal: string;
  shipping: string;
  vat: string;
  total: string;
  note: string | null;
};

export function money(locale: string, currency: string, minor: number) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(minor / 100);
}

export function OrderSummary({ order, labels }: { order: OrderEmailData; labels: SummaryLabels }) {
  const m = (v: number) => money(order.locale, order.currency, v);
  const cell = { fontSize: 14, color: colors.title, padding: "6px 0", margin: 0 } as const;
  return (
    <Section style={{ margin: "16px 0", border: `1px solid ${colors.border}`, borderRadius: 4, padding: "12px 16px" }}>
      <Text style={{ fontFamily: mono, fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: colors.olive, margin: "0 0 8px" }}>
        {labels.title} · {labels.orderNumber} {order.number}
      </Text>
      {order.lines.map((line) => (
        <Row key={line.sku} style={{ borderBottom: `1px solid ${colors.border}` }}>
          <Column style={{ width: "70%" }}>
            <Text style={cell}>
              {line.name} <span style={{ fontFamily: mono, color: colors.text }}>× {line.qty}</span>
            </Text>
          </Column>
          <Column align="right">
            <Text style={{ ...cell, fontFamily: mono }}>{m(line.lineNet)}</Text>
          </Column>
        </Row>
      ))}
      {[
        [labels.subtotal, order.subtotalNet],
        [labels.shipping, order.shippingNet],
        [labels.vat, order.vatTotal],
      ].map(([label, value]) => (
        <Row key={label as string}>
          <Column style={{ width: "70%" }}>
            <Text style={{ ...cell, color: colors.text }}>{label}</Text>
          </Column>
          <Column align="right">
            <Text style={{ ...cell, fontFamily: mono }}>{m(value as number)}</Text>
          </Column>
        </Row>
      ))}
      <Row style={{ borderTop: `1px solid ${colors.text}` }}>
        <Column style={{ width: "70%" }}>
          <Text style={{ ...cell, fontWeight: 600 }}>{labels.total}</Text>
        </Column>
        <Column align="right">
          <Text style={{ ...cell, fontFamily: mono, fontWeight: 700, color: colors.accent }}>{m(order.totalGross)}</Text>
        </Column>
      </Row>
      {labels.note ? <Text style={{ ...cell, fontSize: 12, color: colors.text }}>{labels.note}</Text> : null}
    </Section>
  );
}

export type CustomerEmailProps = {
  order: OrderEmailData;
  company: CompanyFooterData;
  links: EmailLinks;
  layoutLabels: { seller: string; automatic: string; withdraw?: string; withdrawInfo?: string };
  preview: string;
  greeting: string;
  paragraphs: ReactNode[];
  summary: SummaryLabels | null;
  closing: { signature: string; team: string; questions: string };
  extra?: ReactNode;
};

/** Generic customer e-mail: greeting, paragraphs, optional extra block and order summary. */
export function CustomerOrderEmail(props: CustomerEmailProps) {
  return (
    <EmailLayout
      lang={props.order.locale}
      preview={props.preview}
      brand={props.order.brand}
      company={props.company}
      links={props.links}
      labels={props.layoutLabels}
    >
      <P>{props.greeting}</P>
      {props.paragraphs.map((p, i) => (
        <P key={i}>{p}</P>
      ))}
      {props.extra}
      {props.summary ? <OrderSummary order={props.order} labels={props.summary} /> : null}
      <P style={{ color: colors.text, fontSize: 13 }}>{props.closing.questions}</P>
      <P>
        {props.closing.signature}
        <br />
        {props.closing.team}
      </P>
    </EmailLayout>
  );
}

/** Key/value block (bank details etc.). */
export function DetailsTable({ rows }: { rows: [string, string][] }) {
  return (
    <Section style={{ margin: "12px 0", backgroundColor: colors.raised, borderRadius: 4, padding: "8px 16px" }}>
      {rows.map(([label, value]) => (
        <Row key={label}>
          <Column style={{ width: "40%" }}>
            <Text style={{ fontSize: 13, color: colors.text, margin: "4px 0" }}>{label}</Text>
          </Column>
          <Column>
            <Text style={{ fontSize: 14, color: colors.title, margin: "4px 0", fontFamily: mono }}>{value}</Text>
          </Column>
        </Row>
      ))}
    </Section>
  );
}
