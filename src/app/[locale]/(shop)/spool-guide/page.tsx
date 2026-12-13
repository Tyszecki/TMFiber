import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { Button } from "@/components/ui/button";
import { SpoolSelector, type GuideSpool } from "@/components/guide/spool-selector";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getCatalog } from "@/lib/catalog/queries";
import { spoolsByLength } from "@/lib/catalog/spool-guide";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SpoolGuide");
  return pageMetadata({ title: t("title"), description: t("metaDescription"), href: "/spool-guide" });
}

export default async function SpoolGuidePage() {
  const locale = (await getLocale()) as AppLocale;
  const [t, tp, ta, format, catalog] = await Promise.all([
    getTranslations("SpoolGuide"),
    getTranslations("Product"),
    getTranslations("Availability"),
    getFormatter(),
    getCatalog(locale),
  ]);
  const dimName = (key: string) =>
    ["diameter", "height", "length", "width"].includes(key) ? tp(`dimension.${key as "diameter" | "height" | "length" | "width"}`) : key;
  const spools: GuideSpool[] = spoolsByLength(catalog).map((p) => ({
    sku: p.sku,
    name: p.name,
    slug: p.slug,
    lengthKm: p.lengthKm,
    lengthLabel: `${format.number(p.lengthKm)} km`,
    weight: p.weightKg != null ? `${format.number(p.weightKg)} kg` : null,
    dimensions: p.dimensionsMm
      ? Object.entries(p.dimensionsMm)
          .map(([k, v]) => `${dimName(k)} ${format.number(v)} mm`)
          .join(", ")
      : null,
    availability: p.stockQty > 0 ? ta("inStock") : p.allowPreorder ? ta("preorder") : ta("unavailable"),
  }));

  return (
    <Container className="py-12">
      <TechLabel>GUIDE // SPOOL</TechLabel>
      <h1 className="mt-2 mb-4">{t("title")}</h1>
      <p className="mb-10 max-w-prose text-bone-300">{t("intro")}</p>
      <SpoolSelector spools={spools} />
      <section aria-labelledby="guide-notes" className="mt-12 grid gap-8 border-t border-graphite-700 pt-10 lg:grid-cols-2">
        <div>
          <h2 id="guide-notes" className="mb-4 text-2xl">
            {t("notesTitle")}
          </h2>
          <ul className="max-w-prose list-disc space-y-2 pl-5 text-bone-300">
            <li>{t("note1")}</li>
            <li>{t("note2")}</li>
            <li>{t("note3")}</li>
          </ul>
        </div>
        <div className="h-fit rounded border border-signal-600 bg-graphite-800 p-6">
          <h2 className="text-xl">{t("helpTitle")}</h2>
          <p className="mt-3 text-bone-300">{t("helpText")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <Link href="/wholesale">{t("helpCtaQuote")}</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/contact">{t("helpCtaContact")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </Container>
  );
}
