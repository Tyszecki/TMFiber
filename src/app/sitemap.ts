import type { MetadataRoute } from "next";
import { getProductSlugMaps } from "@/lib/catalog/queries";
import { buildSitemap } from "@/lib/seo/sitemap";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap(await getProductSlugMaps());
}
