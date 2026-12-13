import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo/metadata";
import { SPOOL_LENGTHS_KM } from "@/lib/catalog-constants";
import { getCatalog } from "@/lib/catalog/queries";
import { getPublicSettings } from "@/lib/settings/public";
import { showPrices } from "@/lib/settings/schema";
import { defaultCurrencyForLocale } from "@/lib/pricing/money";
import { JsonLd, organizationLd } from "@/lib/seo/json-ld";
import type { AppLocale } from "@/i18n/routing";
import { ThreadHome, type SpoolData } from "@/components/thread/thread-home";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({ href: "/" });
}

/** Home page: the owner's scroll scenario "Jedna nić. Zero szumu." (see docs/decyzje.md). */
export default async function HomePage() {
  const locale = (await getLocale()) as AppLocale;
  const [settings, catalog] = await Promise.all([getPublicSettings(), getCatalog(locale)]);
  const currency = defaultCurrencyForLocale(locale);

  const spools: SpoolData[] = catalog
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

  return (
    <>
      <JsonLd data={organizationLd(settings.company, locale)} />
      <ThreadHome
        spools={spools}
        lengths={spools.length ? spools.map((x) => x.km) : [...SPOOL_LENGTHS_KM]}
        salesEnabled={settings.salesEnabled}
        showPrices={showPrices(settings)}
        currency={currency}
        vatRate={settings.vat.domestic_rate}
        leadTime={settings.leadTimeDays}
      />
    </>
  );
}
