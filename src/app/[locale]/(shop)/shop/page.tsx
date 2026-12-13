import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { BuyerTypeToggle } from "@/components/product/buyer-type-toggle";
import { CatalogCard } from "@/components/shop/catalog-card";
import { ShopFiltersPanel, ShopToolbar } from "@/components/shop/shop-filters";
import {
  applyShopFilters,
  availableLengths,
  parseShopFilters,
  PRODUCT_TYPES,
} from "@/lib/catalog/filters";
import { getCatalog } from "@/lib/catalog/queries";
import { defaultCurrencyForLocale } from "@/lib/pricing/money";
import { getPublicSettings } from "@/lib/settings/public";
import { showPricesToVisitor } from "@/lib/geo/visitor.server";
import { showPrices } from "@/lib/settings/schema";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  const tShop = await getTranslations("Shop");
  return pageMetadata({
    title: t("shop"),
    description: tShop("intro"),
    href: "/shop",
  });
}

async function ShopResults({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/shop">["searchParams"];
}) {
  const locale = (await getLocale()) as AppLocale;
  const t = await getTranslations("Shop");
  const [params, catalog, settings] = await Promise.all([
    searchParams,
    getCatalog(locale),
    getPublicSettings(),
  ]);
  const pricesShown = await showPricesToVisitor(settings);
  const parsed = parseShopFilters(params);
  // Without visible prices, sorting by price would reveal the price order: fall back to the default order.
  const filters =
    !pricesShown && (parsed.sort === "price_asc" || parsed.sort === "price_desc") ? { ...parsed, sort: "default" as const } : parsed;
  const currency = defaultCurrencyForLocale(locale);
  const products = applyShopFilters([...catalog], filters, currency);
  const types = PRODUCT_TYPES.filter((type) =>
    catalog.some((p) => p.type === type),
  );

  if (catalog.length === 0) {
    return (
      <p className="rounded border border-graphite-700 bg-graphite-800 p-6 text-bone-300">
        {t("emptyCatalog")}
      </p>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[13rem_1fr]">
      <aside>
        <ShopFiltersPanel
          filters={filters}
          lengths={availableLengths(catalog)}
        />
      </aside>
      <div className="min-w-0 space-y-6">
        <ShopToolbar filters={filters} types={types} count={products.length} priceSort={pricesShown} />
        {products.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <li key={product.id} className="flex">
                <CatalogCard
                  product={product}
                  currency={currency}
                  vatRate={settings.vat.domestic_rate}
                  showPrice={pricesShown}
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded border border-graphite-700 bg-graphite-800 p-6">
            <p className="text-bone-300">{t("empty")}</p>
            <Link
              href="/shop"
              className="mt-3 inline-block text-sand-400 underline underline-offset-4 hover:text-sand-300"
            >
              {t("clearFilters")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultsSkeleton({ label }: { label: string }) {
  return (
    <div
      aria-busy="true"
      aria-label={label}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <div
          key={i}
          className="h-80 rounded border border-graphite-700 bg-graphite-800"
        />
      ))}
    </div>
  );
}

export default async function ShopPage({
  searchParams,
}: PageProps<"/[locale]/shop">) {
  const t = await getTranslations("Pages");
  const [tShop, settings] = await Promise.all([getTranslations("Shop"), getPublicSettings()]);
  return (
    <Container className="py-12">
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <TechLabel>CATALOG // TMF</TechLabel>
          <h1 className="mt-2">{t("shop")}</h1>
          <p className="mt-3 max-w-prose text-bone-300">{tShop("intro")}</p>
        </div>
        {showPrices(settings) ? <BuyerTypeToggle className="lg:max-w-sm" /> : null}
      </div>
      <Suspense fallback={<ResultsSkeleton label={tShop("loading")} />}>
        <ShopResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
