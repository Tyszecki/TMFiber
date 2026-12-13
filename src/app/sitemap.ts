import type { MetadataRoute } from "next";
import { getProductSlugMaps } from "@/lib/catalog/queries";
import { getGuideSlugMaps } from "@/lib/guides/guides.server";
import { buildSitemap } from "@/lib/seo/sitemap";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, guides] = await Promise.all([getProductSlugMaps(), getGuideSlugMaps()]);
  return buildSitemap(products, Object.values(guides));
}
