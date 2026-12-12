import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { routing } from "@/i18n/routing";
import type { Currency } from "@/lib/pricing/money";
import { sortTiers, type PriceTier } from "@/lib/pricing/tiers";
import { publicStorageUrl } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { Json } from "@/lib/supabase/database.types";
import { localizedText, pickDocuments, pickTranslation } from "./localize";
import type { CatalogProduct, GpsrInfo, LocalizedText, ProductDetail, ProductDocument, SpecItem } from "./types";

export const CATALOG_CACHE_TAG = "catalog";

const LIST_SELECT = `
  id, sku, type, length_km, weight_kg, stock_qty, allow_preorder,
  lead_time_override_min_days, lead_time_override_max_days, sort_order, dimensions_mm,
  product_translations ( locale, name, slug, short_description ),
  product_images ( storage_path, alt, position ),
  product_prices ( currency, min_qty, unit_net, compare_at_net )
` as const;

const DETAIL_SELECT = `
  id, sku, type, length_km, weight_kg, stock_qty, allow_preorder,
  lead_time_override_min_days, lead_time_override_max_days, sort_order,
  dimensions_mm, specs, gpsr, hs_code,
  product_translations ( locale, name, slug, short_description, description_md, in_the_box, seo_title, seo_description ),
  product_images ( storage_path, alt, position ),
  product_documents ( kind, locale, storage_path ),
  product_prices ( currency, min_qty, unit_net, compare_at_net )
` as const;

type PriceRow = { currency: Currency; min_qty: number; unit_net: number; compare_at_net: number | null };
type ImageRow = { storage_path: string; alt: Json; position: number };

function mapPrices(rows: PriceRow[]): Record<Currency, PriceTier[]> {
  const byCurrency = (c: Currency) =>
    sortTiers(
      rows
        .filter((r) => r.currency === c)
        .map((r) => ({ minQty: r.min_qty, unitNet: r.unit_net, compareAtNet: r.compare_at_net })),
    );
  return { PLN: byCurrency("PLN"), EUR: byCurrency("EUR") };
}

function mapImages(rows: ImageRow[], locale: AppLocale, fallbackAlt: string) {
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map((img) => ({
      url: publicStorageUrl("product-images", img.storage_path),
      alt: localizedText(img.alt as LocalizedText, locale) ?? fallbackAlt,
    }));
}

function asArray<T>(value: Json | null | undefined): T[] {
  return Array.isArray(value) ? (value as unknown as T[]) : [];
}

function leadOverride(min: number | null, max: number | null) {
  return min != null && max != null ? { min, max } : null;
}

type ListRow = {
  id: string;
  sku: string;
  type: CatalogProduct["type"];
  length_km: number | null;
  weight_kg: number | null;
  stock_qty: number;
  allow_preorder: boolean;
  lead_time_override_min_days: number | null;
  lead_time_override_max_days: number | null;
  sort_order: number;
  dimensions_mm: Json | null;
  product_translations: { locale: string; name: string; slug: string; short_description: string | null }[];
  product_images: ImageRow[];
  product_prices: PriceRow[];
};

function mapDimensions(value: Json | null): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const dims = Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === "number")) as Record<string, number>;
  return Object.keys(dims).length ? dims : null;
}

function mapListRow(row: ListRow, locale: AppLocale): CatalogProduct | null {
  const tr = pickTranslation(row.product_translations, locale);
  if (!tr) return null;
  const images = mapImages(row.product_images, locale, tr.name);
  return {
    id: row.id,
    sku: row.sku,
    type: row.type,
    lengthKm: row.length_km,
    weightKg: row.weight_kg,
    dimensionsMm: mapDimensions(row.dimensions_mm),
    stockQty: row.stock_qty,
    allowPreorder: row.allow_preorder,
    leadTimeOverride: leadOverride(row.lead_time_override_min_days, row.lead_time_override_max_days),
    sortOrder: row.sort_order,
    name: tr.name,
    slug: tr.slug,
    shortDescription: tr.short_description,
    image: images[0] ?? null,
    prices: mapPrices(row.product_prices),
  };
}

/** All active products, localized. Cached; revalidated via the "catalog" tag. */
export async function getCatalog(locale: AppLocale): Promise<CatalogProduct[]> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("products")
    .select(LIST_SELECT)
    .eq("status", "active")
    .order("sort_order")
    .order("sku");
  if (error) {
    console.error("[catalog] failed to load products", error.message);
    return [];
  }
  return (data as unknown as ListRow[]).map((r) => mapListRow(r, locale)).filter((p): p is CatalogProduct => !!p);
}

/** Slugs of all active products for one locale (for generateStaticParams). */
export async function getProductSlugs(locale: AppLocale): Promise<string[]> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");
  const products = await getCatalog(locale);
  return products.map((p) => p.slug);
}

export type ProductLookup =
  | { status: "found"; product: ProductDetail }
  | { status: "redirect"; slug: string }
  | { status: "not_found" };

/**
 * Product by slug. A slug from another language (e.g. after switching languages)
 * resolves to a redirect to this locale's slug.
 */
export async function getProductBySlug(locale: AppLocale, slug: string): Promise<ProductLookup> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  if (!supabase) return { status: "not_found" };

  const { data: matches, error: matchError } = await supabase
    .from("product_translations")
    .select("product_id, locale")
    .eq("slug", slug)
    .limit(10);
  if (matchError || !matches?.length) return { status: "not_found" };
  const match = matches.find((m) => m.locale === locale) ?? matches[0];

  const { data, error } = await supabase
    .from("products")
    .select(DETAIL_SELECT)
    .eq("id", match.product_id)
    .eq("status", "active")
    .maybeSingle();
  if (error || !data) return { status: "not_found" };

  const row = data as unknown as ListRow & {
    specs: Json;
    gpsr: Json;
    hs_code: string | null;
    product_translations: (ListRow["product_translations"][number] & {
      description_md: string | null;
      in_the_box: string | null;
      seo_title: string | null;
      seo_description: string | null;
    })[];
    product_documents: { kind: ProductDocument["kind"]; locale: AppLocale | null; storage_path: string }[];
  };

  const tr = pickTranslation(row.product_translations, locale);
  if (!tr) return { status: "not_found" };
  if (tr.slug !== slug) return { status: "redirect", slug: tr.slug };

  const base = mapListRow(row, locale);
  if (!base) return { status: "not_found" };

  const [pln, eur] = await Promise.all(
    (["PLN", "EUR"] as const).map((currency) =>
      supabase.rpc("lowest_price_30d", { p_product_id: row.id, p_currency: currency }),
    ),
  );

  const slugs = Object.fromEntries(
    row.product_translations
      .filter((t) => (routing.locales as readonly string[]).includes(t.locale))
      .map((t) => [t.locale, t.slug]),
  ) as ProductDetail["slugs"];

  const documents: ProductDocument[] = pickDocuments(row.product_documents, locale).map((d) => ({
      kind: d.kind,
      locale: d.locale,
      url: publicStorageUrl("product-documents", d.storage_path),
      fileName: d.storage_path.split("/").pop() ?? d.storage_path,
    }));

  return {
    status: "found",
    product: {
      ...base,
      contentLocale: tr.locale as AppLocale,
      slugs,
      descriptionMd: tr.description_md,
      inTheBox: tr.in_the_box,
      seoTitle: tr.seo_title,
      seoDescription: tr.seo_description,
      specs: asArray<SpecItem>(row.specs),
      gpsr: (row.gpsr && typeof row.gpsr === "object" && !Array.isArray(row.gpsr) ? row.gpsr : {}) as GpsrInfo,
      hsCode: row.hs_code,
      images: mapImages(row.product_images, locale, tr.name),
      documents,
      lowestPrice30d: { PLN: pln.data ?? null, EUR: eur.data ?? null },
    },
  };
}

/** Own-language slugs of every active product (for the sitemap; matches hreflang on product pages). */
export async function getProductSlugMaps(): Promise<Partial<Record<AppLocale, string>>[]> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("products")
    .select("sort_order, product_translations ( locale, slug )")
    .eq("status", "active")
    .order("sort_order");
  if (error) {
    console.error("[catalog] failed to load slugs", error.message);
    return [];
  }
  return data.map((row) =>
    Object.fromEntries(
      row.product_translations
        .filter((t) => (routing.locales as readonly string[]).includes(t.locale))
        .map((t) => [t.locale, t.slug]),
    ),
  );
}
