import { connection } from "next/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { getCatalog, getProductBySlug } from "@/lib/catalog/queries";
import { renderDatasheetPdf } from "@/lib/pdf/datasheet";
import { absoluteUrl } from "@/lib/seo/urls";
import { getPublicSettings } from "@/lib/settings/public";

/** Product datasheet (PDF) generated from the catalog: /api/datasheet/<locale>/<SKU>. */
export async function GET(_req: Request, ctx: RouteContext<"/api/datasheet/[lang]/[sku]">) {
  const { lang, sku } = await ctx.params;
  if (!(routing.locales as readonly string[]).includes(lang)) return new Response("Not found", { status: 404 });
  const locale = lang as AppLocale;
  const entry = (await getCatalog(locale)).find((p) => p.sku === decodeURIComponent(sku));
  if (!entry) return new Response("Not found", { status: 404 });
  const result = await getProductBySlug(locale, entry.slug);
  if (result.status !== "found") return new Response("Not found", { status: 404 });
  const settings = await getPublicSettings();
  await connection();
  const pdf = await renderDatasheetPdf({
    product: result.product,
    locale,
    company: settings.company,
    productUrl: absoluteUrl(locale, { pathname: "/product/[slug]", params: { slug: result.product.slug } }),
    generatedAt: new Date(),
  });
  const fileName = `TMFiber-${entry.sku}-${locale}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
