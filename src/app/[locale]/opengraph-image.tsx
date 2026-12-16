import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { createTranslator } from "next-intl";
import { routing, type AppLocale } from "@/i18n/routing";
import { BRAND_NAME } from "@/lib/brand";
import { pdfLocale } from "@/lib/pdf/locale";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = BRAND_NAME;

const fontDir = join(process.cwd(), "src/lib/pdf/fonts");

/** Default share image per language: brand logo, tagline and a technical label (design tokens, no gradients). */
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: current } = await params;
  const locale = pdfLocale((routing.locales as readonly string[]).includes(current) ? (current as AppLocale) : routing.defaultLocale);
  const [messages, regular, semibold, logo] = await Promise.all([
    import(`../../../messages/${locale}.json`).then((m) => m.default),
    readFile(join(fontDir, "IBMPlexSans-Regular.woff")),
    readFile(join(fontDir, "IBMPlexSans-SemiBold.woff")),
    readFile(join(process.cwd(), "public/brand/tmfiber-logo.png")),
  ]);
  const t = createTranslator({ locale, messages, namespace: "Metadata" });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#07080a", color: "#e9ecef", fontFamily: "Plex", border: "1px solid #252b32" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> */}
        <img src={`data:image/png;base64,${logo.toString("base64")}`} alt={BRAND_NAME} width={460} height={171} />
        <div style={{ display: "flex", fontSize: 60, fontWeight: 600, lineHeight: 1.15, maxWidth: 1000 }}>{t("title")}</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9aa1a9", borderTop: "1px solid #252b32", paddingTop: 24 }}>
          <span>SPEC // 1–90 KM</span>
          <span>PL · EU · UA · NATO</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Plex", data: regular, weight: 400, style: "normal" },
        { name: "Plex", data: semibold, weight: 600, style: "normal" },
      ],
    },
  );
}
