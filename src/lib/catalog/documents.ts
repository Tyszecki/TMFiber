import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { publicStorageUrl } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { pickDocuments, pickTranslation } from "./localize";
import { CATALOG_CACHE_TAG } from "./queries";

/** All downloadable documents of active products, grouped by product. */
export async function getAllDocuments(locale: AppLocale) {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("products")
    .select("sku, sort_order, product_translations(locale, name, slug), product_documents(kind, locale, storage_path)")
    .eq("status", "active")
    .order("sort_order");
  return (data ?? [])
    .map((p) => {
      const tr = pickTranslation(p.product_translations, locale);
      return {
        sku: p.sku,
        name: tr?.name ?? p.sku,
        slug: tr?.slug ?? null,
        documents: pickDocuments(p.product_documents, locale).map((d) => ({
          kind: d.kind,
          locale: d.locale,
          url: publicStorageUrl("product-documents", d.storage_path),
        })),
      };
    })
    .filter((p) => p.documents.length);
}
