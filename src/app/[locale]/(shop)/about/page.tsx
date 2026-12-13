import type { Metadata } from "next";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { pageMetadata } from "@/lib/seo/metadata";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { WhyUs } from "@/components/home/why-us";
import { getCatalog } from "@/lib/catalog/queries";
import type { CatalogProduct } from "@/lib/catalog/types";
import { getPublicSettings } from "@/lib/settings/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  const ta = await getTranslations("Info.about");
  return pageMetadata({ title: t("about"), description: ta("intro"), href: "/about" });
}

/** Representative products for the offer cards (SKUs from the catalog; missing ones are skipped). */
const OFFER = [
  { sku: "SP-30K", key: "spools" },
  { sku: "MOD-SKY", key: "sky" },
  { sku: "MOD-GND", key: "ground" },
] as const;

function ProductImage({ product, sizes, className }: { product: CatalogProduct | undefined; sizes: string; className?: string }) {
  if (!product?.image) return null;
  return <Image src={product.image.url} alt={product.image.alt} fill sizes={sizes} className={className} />;
}

export default async function AboutPage() {
  const locale = (await getLocale()) as AppLocale;
  const [t, tp, tc, catalog, settings] = await Promise.all([
    getTranslations("Info.about"),
    getTranslations("Pages"),
    getTranslations("Common"),
    getCatalog(locale),
    getPublicSettings(),
  ]);
  const bySku = (sku: string) => catalog.find((p) => p.sku === sku);
  const hero = bySku("SP-30K") ?? catalog.find((p) => p.type === "spool" && p.image);
  const lead = settings.leadTimeDays;
  const c = settings.company;
  const address = c.address ? `${c.address.street}, ${c.address.postal_code} ${c.address.city}` : null;

  const stats = [
    { value: t("stats.lengthsValue"), label: t("stats.lengthsLabel") },
    { value: t("stats.fibreValue"), label: t("stats.fibreLabel") },
    { value: tc("leadTimeDays", lead), label: t("stats.leadLabel") },
    { value: t("stats.shippingValue"), label: t("stats.shippingLabel") },
  ];
  const steps = (["1", "2", "3", "4"] as const).map((n) => ({ n, title: t(`process.step${n}Title`), text: t(`process.step${n}Text`, lead) }));

  return (
    <>
      {/* Hero */}
      <section aria-labelledby="about-title" className="relative overflow-hidden border-b border-graphite-700">
        <div className="bg-tech-grid absolute inset-0 opacity-60" aria-hidden />
        <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-[1.3fr_1fr] lg:py-24">
          <div>
            <TechLabel>ABOUT // TMF</TechLabel>
            <h1 id="about-title" className="mt-4">
              {tp("about")}
            </h1>
            <p className="mt-6 max-w-prose text-xl text-bone-100">{t("lead")}</p>
            <p className="mt-4 max-w-prose text-bone-300">{t("offerText")}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/shop">
                  {t("shopLink")}
                  <ArrowRight strokeWidth={1.5} aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/contact">{t("ctaContact")}</Link>
              </Button>
            </div>
          </div>
          {hero?.image ? (
            <div className="relative mx-auto aspect-square w-full max-w-md rounded border border-graphite-700 bg-graphite-800">
              <ProductImage product={hero} sizes="(min-width: 1024px) 28rem, 90vw" className="object-contain p-6" />
            </div>
          ) : (
            <Image src="/home/spool-case-olive.png" alt={t("heroImageAlt")} width={559} height={1164} className="mx-auto h-80 w-auto lg:h-[28rem]" />
          )}
        </Container>
      </section>

      {/* Key figures */}
      <section aria-label={t("stats.label")} className="border-b border-graphite-700 bg-graphite-950">
        <Container>
          <dl className="grid grid-cols-2 gap-x-6 divide-graphite-700 lg:grid-cols-4 lg:gap-x-0 lg:divide-x">
            {stats.map((s) => (
              <div key={s.label} className="py-8 lg:px-6 lg:first:pl-0">
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="block font-mono text-xl text-sand-300 font-tabular sm:text-3xl">{s.value}</span>
                  <span className="mt-2 block text-sm text-bone-300">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* Offer with product photos */}
      <section aria-labelledby="offer-title" className="py-20">
        <Container>
          <TechLabel>{t("offerLabel")}</TechLabel>
          <h2 id="offer-title" className="mt-2 mb-10">
            {t("offerTitle")}
          </h2>
          <ul className="grid gap-6 md:grid-cols-3">
            {OFFER.map(({ sku, key }) => {
              const p = bySku(sku);
              return (
                <li key={key} className="group relative flex flex-col overflow-hidden rounded border border-graphite-700 bg-graphite-800 hover:border-signal-500">
                  <div className="relative aspect-[4/3] border-b border-graphite-700 bg-graphite-900">
                    <ProductImage product={p} sizes="(min-width: 768px) 33vw, 100vw" className="object-contain p-6 transition-transform duration-200 group-hover:scale-[1.03]" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-xl">
                      {p ? (
                        <Link
                          href={key === "spools" ? "/spool-guide" : { pathname: "/product/[slug]", params: { slug: p.slug } }}
                          className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-sand-300"
                        >
                          {t(`offerCards.${key}Title`)}
                        </Link>
                      ) : (
                        t(`offerCards.${key}Title`)
                      )}
                    </h3>
                    <p className="mt-3 text-sm text-bone-300">{t(`offerCards.${key}Text`)}</p>
                    <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm text-sand-400" aria-hidden>
                      {t("offerCards.more")}
                      <ArrowRight className="size-4" strokeWidth={1.5} />
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 text-bone-300">{t("offerCards.kits")}</p>
        </Container>
      </section>

      {/* Why TMFiber */}
      <section aria-labelledby="why-title" className="border-y border-graphite-700 bg-graphite-950 py-20">
        <Container>
          <WhyUs />
        </Container>
      </section>

      {/* How an order works */}
      <section aria-labelledby="process-title" className="py-20">
        <Container>
          <TechLabel>{t("process.label")}</TechLabel>
          <h2 id="process-title" className="mt-2 mb-10">
            {t("process.title")}
          </h2>
          <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <li key={s.n} className="rounded border border-graphite-700 bg-graphite-800 p-6">
                <span className="font-mono text-3xl text-signal-300" aria-hidden>
                  0{s.n}
                </span>
                <h3 className="mt-4 text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-bone-300">{s.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Company and contact */}
      <section aria-labelledby="company-title" className="border-t border-graphite-700 py-20">
        <Container className="grid gap-6 lg:grid-cols-2">
          <div className="rounded border border-graphite-700 bg-graphite-800 p-8">
            <TechLabel>{t("companyLabel")}</TechLabel>
            <h2 id="company-title" className="mt-2 mb-6 text-2xl">
              {t("companyDataTitle")}
            </h2>
            <dl className="space-y-3">
              {[
                [t("companyName"), c.legal_name ?? c.brand_name],
                [t("companyAddress"), address],
                [t("companyEmail"), c.email],
                [t("companyPhone"), c.phones.join(", ") || null],
              ]
                .filter((row): row is [string, string] => !!row[1])
                .map(([label, value]) => (
                  <div key={label} className="grid gap-1 sm:grid-cols-[9rem_1fr]">
                    <dt className="text-bone-300">{label}</dt>
                    <dd className="text-bone-100">{value}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <div className="flex flex-col rounded border border-signal-600 bg-graphite-800 p-8">
            <TechLabel>{t("helpLabel")}</TechLabel>
            <h2 className="mt-2 text-2xl">{t("helpTitle")}</h2>
            <p className="mt-4 max-w-prose text-bone-300">{t("helpText")}</p>
            <div className="mt-auto flex flex-wrap gap-3 pt-8">
              <Button asChild variant="secondary">
                <Link href="/wholesale">{t("helpCtaQuote")}</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/spool-guide">{tp("spoolGuide")}</Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
