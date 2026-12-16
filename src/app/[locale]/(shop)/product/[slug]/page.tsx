import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { locale as localeParam } from "next/root-params";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Markdown from "react-markdown";
import { ChevronRight, Download, FileText } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { absoluteUrl, localizedAlternates, OG_LOCALES } from "@/lib/seo/metadata";
import { breadcrumbLd, JsonLd, productLd } from "@/lib/seo/json-ld";
import { BRAND_NAME } from "@/lib/brand";
import { routing, type AppLocale } from "@/i18n/routing";
import { LOCALE_ENDONYMS } from "@/i18n/locale-names";
import { Container } from "@/components/ui/container";
import { SpecTable, type SpecRow } from "@/components/ui/spec-table";
import { TechLabel } from "@/components/ui/tech-label";
import { Gallery } from "@/components/product/gallery";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { CatalogCard } from "@/components/shop/catalog-card";
import { RegisterAlternateSlugs } from "@/lib/alternate-slugs";
import { localizedText } from "@/lib/catalog/localize";
import { buildSpecRows } from "@/lib/catalog/spec-rows";
import { datasheetPath } from "@/lib/pdf/datasheet-path";
import { getCatalog, getProductBySlug, getProductSlugs } from "@/lib/catalog/queries";
import { relatedProducts } from "@/lib/catalog/related";
import type { ProductDetail } from "@/lib/catalog/types";
import { defaultCurrencyForLocale } from "@/lib/pricing/money";
import { getPublicSettings } from "@/lib/settings/public";
import type { ContactPerson } from "@/lib/settings/schema";
import { showPricesToVisitor } from "@/lib/geo/visitor.server";
import { guideKind } from "@/lib/catalog/product-guide";
import { Compatibility, ConnectionDiagram, ForWhom } from "@/components/product/product-guide";

const PLACEHOLDER_SLUG = "__placeholder__";

export async function generateStaticParams() {
  const current = await localeParam();
  const locale = (routing.locales as readonly string[]).includes(current) ? (current as AppLocale) : "pl";
  const slugs = await getProductSlugs(locale);
  // Cache Components requires at least one param; the placeholder renders a 404.
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: PLACEHOLDER_SLUG }];
}

async function loadProduct(slug: string) {
  const locale = (await getLocale()) as AppLocale;
  if (slug === PLACEHOLDER_SLUG) notFound();
  const result = await getProductBySlug(locale, slug);
  if (result.status === "not_found") notFound();
  if (result.status === "redirect") {
    redirect({ href: { pathname: "/product/[slug]", params: { slug: result.slug } }, locale });
  }
  return { locale, product: (result as { product: ProductDetail }).product };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale, product } = await loadProduct(slug);
  const alternates = localizedAlternates(locale, (l) =>
    product.slugs[l] ? { pathname: "/product/[slug]", params: { slug: product.slugs[l]! } } : null,
  );
  const title = product.seoTitle || product.name;
  const description = product.seoDescription || product.shortDescription || undefined;
  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      title,
      description,
      url: alternates.canonical,
      locale: OG_LOCALES[locale],
      images: product.images[0] ? [{ url: product.images[0].url, alt: product.images[0].alt }] : undefined,
    },
  };
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-graphite-700 py-10">
      <h2 id={id} className="mb-6 text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function ContactBlock({ person, pending }: { person: Partial<ContactPerson> | null | undefined; pending: string }) {
  if (!person || !person.name) return <p className="text-bone-300">{pending}</p>;
  return (
    <address className="not-italic text-bone-100">
      <p>{person.name}</p>
      {person.address ? <p className="text-bone-300">{person.address}</p> : null}
      {person.contact ? <p className="text-bone-300">{person.contact}</p> : null}
    </address>
  );
}

function ProductSkeleton() {
  return (
    <Container className="py-8" aria-busy="true">
      <div className="mb-8 h-5 w-64 rounded bg-graphite-800" />
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="aspect-square rounded border border-graphite-700 bg-graphite-800" />
        <div className="space-y-4">
          <div className="h-4 w-24 rounded bg-graphite-800" />
          <div className="h-10 w-3/4 rounded bg-graphite-800" />
          <div className="h-80 rounded border border-graphite-700 bg-graphite-800" />
        </div>
      </div>
    </Container>
  );
}

/** The URL-dependent part streams in, so the layout shell renders instantly on navigation. */
export default function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/[locale]/product/[slug]">, "params">) {
  const { slug } = await params;
  const { locale, product } = await loadProduct(slug);
  const [t, tPages, settings, catalog, format] = await Promise.all([
    getTranslations("Product"),
    getTranslations("Pages"),
    getPublicSettings(),
    getCatalog(locale),
    getFormatter(),
  ]);
  const currency = defaultCurrencyForLocale(locale);
  const vatRate = settings.vat.domestic_rate;
  const pricesShown = await showPricesToVisitor(settings);

  const specRows: SpecRow[] = buildSpecRows(
    product,
    locale,
    {
      length: t("length"),
      dimensions: t("dimensions"),
      weight: t("weight"),
      dimension: { diameter: t("dimension.diameter"), height: t("dimension.height"), length: t("dimension.length"), width: t("dimension.width") },
    },
    (n) => format.number(n),
  );
  // Generated datasheet (from the catalog data) unless the owner uploaded their own.
  const generatedDatasheet = !product.documents.some((d) => d.kind === "datasheet") && specRows.length > 0;

  const gpsr = product.gpsr;
  const euResponsible = gpsr.eu_responsible?.name ? gpsr.eu_responsible : settings.euResponsiblePerson;
  const warnings = localizedText(gpsr.warnings ?? null, locale);
  const related = relatedProducts(product, catalog);
  const kind = guideKind(product);
  const tGuide = await getTranslations("Product.guide");

  const productUrl = absoluteUrl(locale, { pathname: "/product/[slug]", params: { slug: product.slug } });
  return (
    <>
      <JsonLd
        data={[
          productLd(product, { url: productUrl, currency, vatRate, brand: settings.company.brand_name || BRAND_NAME, showPrice: pricesShown }),
          breadcrumbLd([
            { name: t("home"), url: absoluteUrl(locale, "/") },
            { name: tPages("shop"), url: absoluteUrl(locale, "/shop") },
            { name: product.name, url: productUrl },
          ]),
        ]}
      />
      <RegisterAlternateSlugs slugs={product.slugs} />
      <Container className="py-8">
        <nav aria-label={t("breadcrumb")} className="mb-8">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-bone-300">
            <li>
              <Link href="/" className="hover:text-sand-400">
                {t("home")}
              </Link>
            </li>
            <ChevronRight className="size-4" strokeWidth={1.5} aria-hidden />
            <li>
              <Link href="/shop" className="hover:text-sand-400">
                {tPages("shop")}
              </Link>
            </li>
            <ChevronRight className="size-4" strokeWidth={1.5} aria-hidden />
            <li aria-current="page" className="text-bone-100">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2">
          <Gallery images={product.images} name={product.name} />
          <div>
            <TechLabel>SKU {product.sku}</TechLabel>
            <h1 className="mt-2 text-3xl lg:text-4xl" lang={product.contentLocale !== locale ? product.contentLocale : undefined}>
              {product.name}
            </h1>
            {product.shortDescription ? (
              <p className="mt-4 max-w-prose text-bone-300">{product.shortDescription}</p>
            ) : null}
            <div className="mt-8 rounded border border-graphite-700 bg-graphite-800 p-5">
              <PurchasePanel
                productId={product.id}
                sku={product.sku}
                salesEnabled={settings.salesEnabled && pricesShown}
                tiers={pricesShown ? product.prices[currency] : []}
                currency={currency}
                vatRate={vatRate}
                lowest30d={pricesShown ? product.lowestPrice30d[currency] : null}
                stockQty={product.stockQty}
                allowPreorder={product.allowPreorder}
                leadTimeOverride={product.leadTimeOverride}
                defaultLeadTime={settings.leadTimeDays}
              />
            </div>
            <p className="mt-4 text-sm text-bone-300">
              <Link href="/wholesale" className="text-sand-400 underline underline-offset-4 hover:text-sand-300">
                {t("wholesaleCta")}
              </Link>
            </p>
          </div>
        </div>

        {kind ? (
          <Section id="for-whom" title={tGuide("forWhomTitle")}>
            <ForWhom kind={kind} />
          </Section>
        ) : null}

        {product.descriptionMd ? (
          <Section id="description" title={t("description")}>
            <div className="prose-doc text-bone-100">
              <Markdown>{product.descriptionMd}</Markdown>
            </div>
          </Section>
        ) : null}

        <div className="grid gap-x-10 lg:grid-cols-2">
          <Section id="specs" title={t("specs")}>
            <div className="rounded border border-graphite-700 bg-graphite-800 px-4">
              <SpecTable rows={specRows} />
            </div>
            {product.specs.length === 0 ? <p className="mt-3 text-sm text-bone-300">{t("specsMissing")}</p> : null}
          </Section>

          <Section id="in-the-box" title={t("inTheBox")}>
            {product.inTheBox ? (
              <ul className="space-y-2">
                {product.inTheBox
                  .split("\n")
                  .map((line) => line.replace(/^[-*]\s*/, "").trim())
                  .filter(Boolean)
                  .map((line) => (
                    <li key={line} className="flex gap-3 border-b border-graphite-700 pb-2">
                      <span className="tech-label pt-0.5">—</span>
                      {line}
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-bone-300">{t("infoPending")}</p>
            )}
          </Section>
        </div>

        {kind && kind !== "accessory" ? (
          <>
            <Section id="compatibility" title={tGuide("compatTitle")}>
              <Compatibility kind={kind} />
            </Section>
            <Section id="connection" title={tGuide("diagramTitle")}>
              <ConnectionDiagram kind={kind} showNote={!product.documents.some((d) => d.kind === "manual")} />
            </Section>
          </>
        ) : null}

        <div className="grid gap-x-10 lg:grid-cols-2">
          <Section id="documents" title={t("documents")}>
            {product.documents.length || generatedDatasheet ? (
              <ul className="space-y-2">
                {generatedDatasheet ? (
                  <li>
                    <a
                      href={datasheetPath(locale, product.sku)}
                      download
                      data-track="datasheet"
                      className="flex items-center gap-3 rounded border border-graphite-700 bg-graphite-800 p-3 hover:border-signal-500"
                    >
                      <FileText className="size-5 text-signal-300" strokeWidth={1.5} aria-hidden />
                      <span className="flex-1">{t("documentKind.datasheet")}</span>
                      <span className="tech-label">PDF</span>
                      <Download className="size-4 text-sand-400" strokeWidth={1.5} aria-hidden />
                    </a>
                  </li>
                ) : null}
                {product.documents.map((doc) => (
                  <li key={doc.url}>
                    <a
                      href={doc.url}
                      download
                      data-track={doc.kind}
                      className="flex items-center gap-3 rounded border border-graphite-700 bg-graphite-800 p-3 hover:border-signal-500"
                    >
                      <FileText className="size-5 text-signal-300" strokeWidth={1.5} aria-hidden />
                      <span className="flex-1">
                        {t(`documentKind.${doc.kind}`)}
                        {doc.locale && doc.locale !== locale ? (
                          <span className="ml-2 text-sm text-bone-300">({LOCALE_ENDONYMS[doc.locale]})</span>
                        ) : null}
                      </span>
                      <span className="tech-label">PDF</span>
                      <Download className="size-4 text-sand-400" strokeWidth={1.5} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-bone-300">{t("documentsMissing")}</p>
            )}
          </Section>

          <Section id="safety" title={t("safety")}>
            <dl className="grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="tech-label mb-1">{t("manufacturer")}</dt>
                <dd>
                  <ContactBlock person={gpsr.manufacturer} pending={t("infoPending")} />
                </dd>
              </div>
              <div>
                <dt className="tech-label mb-1">{t("euResponsible")}</dt>
                <dd>
                  <ContactBlock person={euResponsible} pending={t("infoPending")} />
                </dd>
              </div>
              <div>
                <dt className="tech-label mb-1">{t("modelId")}</dt>
                <dd className="font-mono">{gpsr.model_id || product.sku}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="tech-label mb-1">{t("warnings")}</dt>
                <dd className={warnings ? "whitespace-pre-line" : "text-bone-300"}>{warnings ?? t("infoPending")}</dd>
              </div>
            </dl>
          </Section>
        </div>

        {related.length ? (
          <Section id="related" title={t("related")}>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id} className="flex">
                  <CatalogCard product={p} currency={currency} vatRate={vatRate} showPrice={pricesShown} />
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
      </Container>
    </>
  );
}
