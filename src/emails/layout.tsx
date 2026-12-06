import { Body, Container, Head, Hr, Html, Img, Link, Preview, Section, Text } from "react-email";
import type { ReactNode } from "react";
import type { CompanyFooterData, EmailLinks } from "./types";

/** Light e-mail theme (paper-50 background, ink-900 text) – see docs/design.md. */
export const colors = {
  paper: "#F4F1EA",
  white: "#FFFFFF",
  ink: "#1E2224",
  muted: "#4A5054",
  border: "#D9D4C7",
  accent: "#8A6512",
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
      <Head />
      <Preview>{props.preview}</Preview>
      <Body style={{ backgroundColor: colors.paper, margin: 0, padding: "24px 0", fontFamily: font }}>
        <Container style={{ maxWidth: 600, backgroundColor: colors.white, border: `1px solid ${colors.border}`, borderRadius: 4 }}>
          <Section style={{ padding: "16px 28px", backgroundColor: colors.ink, borderRadius: "4px 4px 0 0" }}>
            <Link href={props.links.site} style={{ color: colors.white, fontSize: 20, fontWeight: 600, letterSpacing: "0.04em", textDecoration: "none" }}>
              {/* Absolute URL: e-mail clients load images from the public site. */}
              <Img src={new URL("/brand/tmfiber-logo.png", props.links.site).toString()} alt={props.brand} width={180} height={67} style={{ display: "block" }} />
            </Link>
          </Section>
          <Section style={{ padding: "8px 28px 20px", color: colors.ink, fontSize: 15, lineHeight: "1.6" }}>{props.children}</Section>
          {labels.withdraw ? (
            <Section style={{ padding: "0 28px 16px" }}>
              <Text style={{ fontSize: 13, color: colors.muted, margin: "0 0 4px" }}>{labels.withdrawInfo}</Text>
              <Link href={props.links.withdrawal} style={{ fontSize: 14, color: colors.accent, textDecoration: "underline" }}>
                {labels.withdraw}
              </Link>
            </Section>
          ) : null}
          <Hr style={{ borderColor: colors.border, margin: 0 }} />
          <Section style={{ padding: "16px 28px", fontSize: 12, color: colors.muted, lineHeight: "1.5" }}>
            <Text style={{ margin: 0, fontSize: 12, color: colors.muted }}>
              {labels.seller}: {[company.legalName, company.address, company.vatId].filter(Boolean).join(", ")}
            </Text>
            <Text style={{ margin: 0, fontSize: 12, color: colors.muted }}>
              {[company.email, ...company.phones].filter(Boolean).join(" · ")}
            </Text>
            <Text style={{ margin: "8px 0 0", fontSize: 12, color: colors.muted }}>{labels.automatic}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function P({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <Text style={{ fontSize: 15, lineHeight: "1.6", margin: "12px 0", color: colors.ink, ...style }}>{children}</Text>;
}
