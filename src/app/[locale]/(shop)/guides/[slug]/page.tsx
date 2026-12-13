import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as localeParam } from "next/root-params";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { GuideMarkdown } from "@/components/guides/guide-markdown";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { RegisterAlternateSlugs } from "@/lib/alternate-slugs";
import { BRAND_NAME } from "@/lib/brand";
import { getGuideBySlug, getGuideList, getGuideSlugMaps } from "@/lib/guides/guides.server";
import { articleLd, breadcrumbLd, JsonLd } from "@/lib/seo/json-ld";
import { absoluteUrl, localizedAlternates, OG_LOCALES } from "@/lib/seo/metadata";

export async function generateStaticParams() {
  const current = await localeParam();
  const locale = (routing.locales as readonly string[]).includes(current) ? (current as AppLocale) : "pl";
  const guides = await getGuideList(locale);
  return guides.length ? guides.map((g) => ({ slug: g.slug })) : [{ slug: "__placeholder__" }];
}

async function load(slug: string) {
  const locale = (await getLocale()) as AppLocale;
  const found = await getGuideBySlug(locale, slug);
  if (!found) notFound();
  return { locale, ...found };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/guides/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale, guide, slugs } = await load(slug);
  const alternates = localizedAlternates(locale, (l) => (slugs[l] ? { pathname: "/guides/[slug]", params: { slug: slugs[l]! } } : null));
  return {
    title: guide.title,
    description: guide.description,
    alternates,
    openGraph: {
      type: "article",
      siteName: BRAND_NAME,
      title: `${guide.title} | ${BRAND_NAME}`,
      description: guide.description,
      url: alternates.canonical,
      locale: OG_LOCALES[locale],
      modifiedTime: guide.updated,
    },
  };
}

export default async function GuidePage({ params }: PageProps<"/[locale]/guides/[slug]">) {
  const { slug } = await params;
  const { locale, guide, slugs } = await load(slug);
  const [t, tp, format, list, slugMaps] = await Promise.all([
    getTranslations("Guides"),
    getTranslations("Product"),
    getFormatter(),
    getGuideList(locale),
    getGuideSlugMaps(),
  ]);
  const url = absoluteUrl(locale, { pathname: "/guides/[slug]", params: { slug } });
  const others = list.filter((g) => g.key !== guide.key);
  return (
    <>
      <JsonLd
        data={[
          articleLd({ title: guide.title, description: guide.description, url, updated: guide.updated, locale, brand: BRAND_NAME }),
          breadcrumbLd([
            { name: tp("home"), url: absoluteUrl(locale, "/") },
            { name: t("title"), url: absoluteUrl(locale, "/guides") },
            { name: guide.title, url },
          ]),
        ]}
      />
      <RegisterAlternateSlugs slugs={slugs} />
      <Container className="max-w-4xl py-12">
        <nav aria-label={tp("breadcrumb")} className="mb-8">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-bone-300">
            <li>
              <Link href="/" className="hover:text-sand-400">
                {tp("home")}
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-4" strokeWidth={1.5} />
            </li>
            <li>
              <Link href="/guides" className="hover:text-sand-400">
                {t("title")}
              </Link>
            </li>
          </ol>
        </nav>
        <article>
          <TechLabel>GUIDE // {String(list.findIndex((g) => g.key === guide.key) + 1).padStart(2, "0")}</TechLabel>
          <h1 className="mt-2 mb-4">{guide.title}</h1>
          <p className="mb-2 max-w-prose text-lg text-bone-300">{guide.description}</p>
          <p className="mb-10 font-mono text-xs text-bone-300">
            {t("updated", { date: format.dateTime(new Date(`${guide.updated}T12:00:00Z`), { dateStyle: "long" }) })}
          </p>
          <GuideMarkdown body={guide.body} locale={locale} guideSlugs={slugMaps} />
        </article>
        <aside className="mt-12 rounded border border-signal-600 bg-graphite-800 p-6">
          <h2 className="text-xl">{t("helpTitle")}</h2>
          <p className="mt-3 max-w-prose text-bone-300">{t("helpText")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <Link href="/spool-guide">{t("ctaSpoolGuide")}</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/wholesale">{t("ctaQuote")}</Link>
            </Button>
          </div>
        </aside>
        {others.length ? (
          <section aria-labelledby="more-guides" className="mt-12 border-t border-graphite-700 pt-8">
            <h2 id="more-guides" className="mb-4 text-2xl">
              {t("moreTitle")}
            </h2>
            <ul className="space-y-3">
              {others.map((g) => (
                <li key={g.key}>
                  <Link href={{ pathname: "/guides/[slug]", params: { slug: g.slug } }} className="text-sand-400 underline-offset-4 hover:underline">
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Container>
    </>
  );
}
