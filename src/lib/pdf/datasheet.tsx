import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { createTranslator } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { buildSpecRows } from "@/lib/catalog/spec-rows";
import type { ProductDetail } from "@/lib/catalog/types";
import { getMessagesFor } from "@/lib/email/translator";
import type { CompanySettings } from "@/lib/settings/schema";
import { pdfLocale } from "./locale";

const fontDir = path.join(process.cwd(), "src", "lib", "pdf", "fonts");
const LOGO_PATH = path.join(process.cwd(), "src", "lib", "pdf", "assets", "tmfiber-logo.png");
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
  page: { fontFamily: "Plex", fontSize: 9.5, color: "#1E2224", padding: 36, paddingBottom: 64, lineHeight: 1.45 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 },
  logo: { width: 150, height: 56, borderRadius: 3 },
  docTitle: { fontSize: 8, textTransform: "uppercase", letterSpacing: 1, color: "#4A5054", textAlign: "right" },
  sku: { fontSize: 11, fontWeight: 600, textAlign: "right", marginTop: 2 },
  name: { fontSize: 18, fontWeight: 600, lineHeight: 1.25, marginBottom: 6 },
  lead: { color: "#4A5054", marginBottom: 14 },
  top: { flexDirection: "row", gap: 18, marginBottom: 6 },
  photo: { width: 150, height: 150, objectFit: "contain", borderWidth: 1, borderColor: "#D9D4C7", borderRadius: 3 },
  section: { marginTop: 14 },
  label: { fontSize: 7.5, textTransform: "uppercase", letterSpacing: 0.8, color: "#4A5054", marginBottom: 5 },
  table: { borderWidth: 1, borderColor: "#D9D4C7", borderRadius: 3 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#D9D4C7" },
  rowLast: { flexDirection: "row" },
  th: { width: "45%", padding: 5, color: "#4A5054", backgroundColor: "#F4F1EA" },
  td: { width: "55%", padding: 5 },
  para: { marginBottom: 5 },
  bullet: { flexDirection: "row", gap: 6, marginBottom: 2 },
  footer: { position: "absolute", left: 36, right: 36, bottom: 24, borderTopWidth: 1, borderColor: "#D9D4C7", paddingTop: 6, fontSize: 7.5, color: "#4A5054" },
});

/** Plain text from the product's Markdown description: paragraphs without formatting marks. */
export function markdownToParagraphs(md: string | null): string[] {
  if (!md) return [];
  return md
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[*_`]+/g, "")
        .replace(/\s*\n\s*/g, " ")
        .trim(),
    )
    .filter(Boolean);
}

/** Lines of the "in the box" text without list markers. */
export function boxLines(text: string | null): string[] {
  if (!text) return [];
  return text
    .split("\n")
    .map((l) => l.replace(/^\s*(?:[-*•–—]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

async function loadPhoto(url: string | undefined): Promise<{ data: Buffer; format: "png" | "jpg" } | null> {
  if (!url) return null;
  const format = /\.png$/i.test(url) ? "png" : /\.jpe?g$/i.test(url) ? "jpg" : null;
  if (!format) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return { data: Buffer.from(await res.arrayBuffer()), format };
  } catch {
    return null;
  }
}

export type DatasheetInput = {
  product: ProductDetail;
  locale: AppLocale;
  company: CompanySettings;
  productUrl: string;
  /** Date shown in the footer (the route passes the current date). */
  generatedAt: Date;
};

/** Product datasheet generated from catalog data only (no extra claims). */
export async function renderDatasheetPdf({ product, locale: requested, company, productUrl, generatedAt }: DatasheetInput): Promise<Buffer> {
  const locale = pdfLocale(requested);
  registerFonts();
  const messages = await getMessagesFor(locale);
  const t = createTranslator({ locale, messages, namespace: "Datasheet" });
  const tp = createTranslator({ locale, messages, namespace: "Product" });
  const num = new Intl.NumberFormat(locale);
  const rows = buildSpecRows(
    product,
    locale,
    {
      length: tp("length"),
      dimensions: tp("dimensions"),
      weight: tp("weight"),
      dimension: { diameter: tp("dimension.diameter"), height: tp("dimension.height"), length: tp("dimension.length"), width: tp("dimension.width") },
    },
    (n) => num.format(n),
  );
  const description = markdownToParagraphs(product.descriptionMd);
  const box = boxLines(product.inTheBox);
  const photo = await loadPhoto(product.images[0]?.url);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Warsaw" }).format(generatedAt);
  const a = company.address;
  const seller = [
    company.legal_name ?? company.brand_name,
    a ? `${a.street}, ${a.postal_code} ${a.city}` : null,
    company.email,
    company.phones.join(", ") || null,
  ]
    .filter(Boolean)
    .join(" · ");

  const doc = (
    <Document title={`${t("title")} – ${product.name}`} author={company.legal_name ?? company.brand_name} language={locale}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          <Image src={{ data: readFileSync(LOGO_PATH), format: "png" }} style={s.logo} />
          <View>
            <Text style={s.docTitle}>{t("title")}</Text>
            <Text style={s.sku}>SKU {product.sku}</Text>
          </View>
        </View>

        <View style={s.top}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{product.name}</Text>
            {product.shortDescription ? <Text style={s.lead}>{product.shortDescription}</Text> : null}
            {description.map((p, i) => (
              <Text key={i} style={s.para}>
                {p}
              </Text>
            ))}
          </View>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          {photo ? <Image src={photo} style={s.photo} /> : null}
        </View>

        {rows.length ? (
          <View style={s.section}>
            <Text style={s.label}>{tp("specs")}</Text>
            <View style={s.table}>
              {rows.map((r, i) => (
                <View key={r.label} style={i === rows.length - 1 ? s.rowLast : s.row} wrap={false}>
                  <Text style={s.th}>{r.label}</Text>
                  <Text style={s.td}>{r.value}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {box.length ? (
          <View style={s.section} wrap={false}>
            <Text style={s.label}>{tp("inTheBox")}</Text>
            {box.map((line) => (
              <View key={line} style={s.bullet}>
                <Text>–</Text>
                <Text>{line}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={s.footer} fixed>
          <Text>{seller}</Text>
          <Text>{t("footer", { date, url: productUrl })}</Text>
        </View>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
