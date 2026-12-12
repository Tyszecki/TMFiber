import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getLocale, getTranslations } from "next-intl/server";
import { Download } from "lucide-react";
import { InfoPage, InfoSection } from "@/components/layout/info-page";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getAllDocuments } from "@/lib/catalog/documents";
import { getCatalog } from "@/lib/catalog/queries";
import { datasheetPath } from "@/lib/pdf/datasheet-path";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return pageMetadata({ title: t("documents"), href: "/documents" });
}

export default async function DocumentsPage() {
  const locale = (await getLocale()) as AppLocale;
  const [t, tp, tProduct, uploaded, catalog] = await Promise.all([
    getTranslations("Info.documents"),
    getTranslations("Pages"),
    getTranslations("Product"),
    getAllDocuments(locale),
    getCatalog(locale),
  ]);
  // Every product gets a datasheet generated from the catalog unless the owner uploaded one.
  const products = catalog.map((p) => {
    const docs = uploaded.find((u) => u.sku === p.sku)?.documents ?? [];
    const generated = docs.some((d) => d.kind === "datasheet") ? [] : [{ kind: "datasheet" as const, url: datasheetPath(locale, p.sku) }];
    return { sku: p.sku, name: p.name, slug: p.slug as string | null, documents: [...generated, ...docs] };
  });
  return (
    <InfoPage label="DOCS // 01" title={tp("documents")} intro={t("intro")}>
      <InfoSection id="products" title={t("productsTitle")}>
        {products.length ? (
          <ul className="space-y-4">
            {products.map((p) => (
              <li key={p.sku} className="rounded border border-graphite-700 bg-graphite-800 p-4">
                <p className="font-medium">
                  {p.slug ? (
                    <Link href={{ pathname: "/product/[slug]", params: { slug: p.slug } }} className="hover:text-sand-300">
                      {p.name}
                    </Link>
                  ) : (
                    p.name
                  )}
                </p>
                <ul className="mt-2 space-y-1">
                  {p.documents.map((d) => (
                    <li key={d.url}>
                      <a href={d.url} download data-track={d.kind} className="inline-flex items-center gap-2 text-sand-400 underline underline-offset-4">
                        <Download className="size-4" strokeWidth={1.5} aria-hidden />
                        {tProduct(`documentKind.${d.kind}`)}
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-bone-300">{tProduct("documentsMissing")}</p>
        )}
      </InfoSection>
      <InfoSection id="legal" title={t("legalTitle")}>
        <ul className="space-y-2">
          {(["/terms", "/privacy", "/cookies"] as const).map((href) => (
            <li key={href}>
              <Link href={href} className="text-sand-400 underline underline-offset-4">
                {tp(href === "/terms" ? "terms" : href === "/privacy" ? "privacy" : "cookies")}
              </Link>
            </li>
          ))}
        </ul>
      </InfoSection>
    </InfoPage>
  );
}
