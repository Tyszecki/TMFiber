import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Inter_Tight, Oswald } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import Script from "next/script";
import { routing } from "@/i18n/routing";
import { BRAND_NAME, SITE_URL } from "@/lib/brand";
import "../globals.css";

// "subsets" only decides which files are preloaded; other ranges (e.g. Cyrillic) still load on demand.
const oswald = Oswald({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  variable: "--font-oswald",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  preload: false,
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

// Headings of the home page ("Jedna nić" scenario); loaded only where used.
const interTight = Inter_Tight({
  subsets: ["latin", "latin-ext"],
  preload: false,
  weight: ["500", "600"],
  variable: "--font-inter-tight",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${BRAND_NAME} – ${t("title")}`, template: `%s | ${BRAND_NAME}` },
    description: t("description"),
    verification: siteVerification(),
  };
}

/** Search Console / Bing Webmaster ownership meta tags (codes from env; not secret). */
function siteVerification(): Metadata["verification"] {
  const google = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = process.env.BING_SITE_VERIFICATION?.trim();
  if (!google && !bing) return undefined;
  return { google: google || undefined, other: bing ? { "msvalidate.01": bing } : undefined };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations("Common");

  return (
    <html lang={locale} className={`${oswald.variable} ${plexSans.variable} ${plexMono.variable} ${interTight.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="sr-only z-50 rounded bg-sand-400 px-4 py-2 text-ink-900 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? (
          // Cookie-less statistics (no consent banner needed), only when configured.
          <Script defer data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN} src="https://plausible.io/js/script.js" />
        ) : null}
      </body>
    </html>
  );
}
