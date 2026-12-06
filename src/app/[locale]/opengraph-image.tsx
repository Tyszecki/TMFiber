import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { createTranslator } from "next-intl";
import { routing, type AppLocale } from "@/i18n/routing";
import { BRAND_NAME } from "@/lib/brand";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = BRAND_NAME;

const fontDir = join(process.cwd(), "src/lib/pdf/fonts");

/** Default share image per language: brand, tagline and a technical label (design tokens, no gradients). */
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: current } = await params;
  const locale: AppLocale = (routing.locales as readonly string[]).includes(current) ? (current as AppLocale) : routing.defaultLocale;
  const [messages, regular, semibold] = await Promise.all([
    import(`../../../messages/${locale}.json`).then((m) => m.default),
    readFile(join(fontDir, "IBMPlexSans-Regular.woff")),
    readFile(join(fontDir, "IBMPlexSans-SemiBold.woff")),
  ]);
  const t = createTranslator({ locale, messages, namespace: "Metadata" });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#1e2224", color: "#e9e4d6", fontFamily: "Plex", border: "1px solid #3a4044" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 28, border: "6px solid #c8b27a", display: "flex" }} />
          <div style={{ fontSize: 48, fontWeight: 600, letterSpacing: 2 }}>{BRAND_NAME}</div>
        </div>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 600, lineHeight: 1.15, maxWidth: 1000 }}>{t("title")}</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#b9b29c", borderTop: "1px solid #3a4044", paddingTop: 24 }}>
          <span>SPEC // 5–50 KM</span>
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
