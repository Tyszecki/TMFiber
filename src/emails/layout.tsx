import { Body, Container, Head, Hr, Html, Img, Link, Preview, Section, Text } from "react-email";
import type { ReactNode } from "react";
import type { CompanyFooterData, EmailLinks } from "./types";

/**
 * Dark e-mail theme matching the site (docs/design.md, graphite/bone/sand tokens).
 * The same look is used by the Supabase Auth templates (scripts/generate-auth-emails.mjs).
 */
export const colors = {
  page: "#14171A", // graphite-950
  card: "#1E2224", // graphite-900
  raised: "#2B3033", // graphite-800
  border: "#3A4044", // graphite-700
  title: "#E9E4D6", // bone-100
  text: "#B9B29C", // bone-300
  accent: "#C8B27A", // sand-400
  link: "#D9C89D", // sand-300
  olive: "#A3AD72", // olive-300
};

const font = "'IBM Plex Sans', 'Segoe UI', Arial, sans-serif";
export const mono = "'IBM Plex Mono', Consolas, 'Courier New', monospace";

export function EmailLayout(props: {
  lang: string;
  preview: string;
  brand: string;
  company: CompanyFooterData;
  links: EmailLinks;
  labels: { seller: string; automatic: string; withdraw?: string; withdrawInfo?: string };
  children: ReactNode;
}) {
  const { company, labels } = props;
  return (
    <Html lang={props.lang}>
      <Head>
        <meta name="color-scheme" content="dark" />
        <meta name="supported-color-schemes" content="dark" />
      </Head>
      <Preview>{props.preview}</Preview>
      <Body style={{ backgroundColor: colors.page, margin: 0, padding: "24px 12px", fontFamily: font }}>
        <Container style={{ maxWidth: 600, backgroundColor: colors.card, border: `1px solid ${colors.border}`, borderRadius: 4 }}>
          <Section style={{ backgroundColor: colors.page, borderBottom: `1px solid ${colors.border}`, borderRadius: "4px 4px 0 0", lineHeight: 0 }}>
            <Link href={props.links.site}>
              {/* Absolute URL: e-mail clients load images from the public site. JPEG, so forced dark mode keeps it intact. */}
              <Img
                src={new URL("/email/banner.jpg", props.links.site).toString()}
                alt={props.brand}
                width={600}
                height={280}
                style={{ display: "block", width: "100%", maxWidth: 600, height: "auto", borderRadius: "4px 4px 0 0" }}
              />
            </Link>
          </Section>
          <Section style={{ padding: "16px 32px 24px", color: colors.text, fontSize: 15, lineHeight: "1.6" }}>{props.children}</Section>
          {labels.withdraw ? (
            <Section style={{ padding: "0 32px 20px" }}>
              <Text style={{ fontSize: 13, color: colors.text, margin: "0 0 4px" }}>{labels.withdrawInfo}</Text>
              <Link href={props.links.withdrawal} style={{ fontSize: 14, color: colors.link, textDecoration: "underline" }}>
                {labels.withdraw}
              </Link>
            </Section>
          ) : null}
          <Hr style={{ border: "none", borderTop: `1px solid ${colors.border}`, margin: 0 }} />
          <Section style={{ padding: "18px 32px", fontSize: 12, color: colors.text, lineHeight: "1.6" }}>
            <Link href={props.links.site} style={{ fontSize: 12, fontWeight: 600, color: colors.link, textDecoration: "none" }}>
              {new URL(props.links.site).host}
            </Link>
            <Text style={{ margin: "4px 0 0", fontSize: 12, color: colors.text }}>
              {labels.seller}: {[company.legalName, company.address, company.vatId].filter(Boolean).join(", ")}
            </Text>
            <Text style={{ margin: 0, fontSize: 12, color: colors.text }}>
              {[company.email, ...company.phones].filter(Boolean).join(" · ")}
            </Text>
            <Text style={{ margin: "8px 0 0", fontSize: 12, color: colors.text }}>{labels.automatic}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function P({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <Text style={{ fontSize: 15, lineHeight: "1.6", margin: "12px 0", color: colors.title, ...style }}>{children}</Text>;
}
