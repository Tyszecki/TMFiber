import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo/metadata";
import { SPOOL_LENGTHS_KM } from "@/lib/catalog-constants";
import { getCatalog } from "@/lib/catalog/queries";
import { getPublicSettings } from "@/lib/settings/public";
import { Suspense } from "react";
import { showPricesToVisitor } from "@/lib/geo/visitor.server";
import type { PublicSettings } from "@/lib/settings/schema";
import { defaultCurrencyForLocale } from "@/lib/pricing/money";
import { JsonLd, organizationLd } from "@/lib/seo/json-ld";
import type { AppLocale } from "@/i18n/routing";
import { ThreadHome, type SpoolData } from "@/components/thread/thread-home";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({ href: "/" });
}

/**
 * Home page: the owner's scroll scenario "Jedna nić. Zero szumu." (see docs/decyzje.md).
 * The static shell never contains prices; the priced version streams in per request only for
 * visitors from whitelisted countries (prices are never sent to the browser otherwise).
 */
export default async function HomePage() {
  const locale = (await getLocale()) as AppLocale;
  const [settings, catalog] = await Promise.all([getPublicSettings(), getCatalog(locale)]);
  const view = { locale, settings, spools: toSpools(catalog, defaultCurrencyForLocale(locale)) };
  return (
    <>
      <JsonLd data={organizationLd(settings.company, locale)} />
      <Suspense fallback={<HomeView {...view} pricesShown={false} />}>
        <PricedHome {...view} />
      </Suspense>
    </>
  );
}

type HomeViewProps = { locale: AppLocale; settings: PublicSettings; spools: SpoolData[] };

async function PricedHome(props: HomeViewProps) {
  return <HomeView {...props} pricesShown={await showPricesToVisitor(props.settings)} />;
}

function HomeView({ locale, settings, spools, pricesShown }: HomeViewProps & { pricesShown: boolean }) {
  return (
    <ThreadHome
      spools={pricesShown ? spools : spools.map((s) => ({ ...s, tiers: [] }))}
      lengths={spools.length ? spools.map((x) => x.km) : [...SPOOL_LENGTHS_KM]}
      salesEnabled={settings.salesEnabled && pricesShown}
      showPrices={pricesShown}
      currency={defaultCurrencyForLocale(locale)}
      vatRate={settings.vat.domestic_rate}
      leadTime={settings.leadTimeDays}
    />
  );
}

function toSpools(catalog: Awaited<ReturnType<typeof getCatalog>>, currency: ReturnType<typeof defaultCurrencyForLocale>): SpoolData[] {
  return catalog
    .filter((p) => p.type === "spool" && p.lengthKm != null)
    .map((p) => ({
      id: p.id,
      sku: p.sku,
      km: p.lengthKm!,
      name: p.name,
      slug: p.slug,
      weightKg: p.weightKg,
      diameterMm: p.dimensionsMm?.diameter ?? null,
      heightMm: p.dimensionsMm?.height ?? null,
      stockQty: p.stockQty,
      allowPreorder: p.allowPreorder,
      leadTimeOverride: p.leadTimeOverride,
      tiers: p.prices[currency],
    }))
    .sort((a, b) => a.km - b.km);
}
