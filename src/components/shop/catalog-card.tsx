import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/pricing/money";
import { ProductCard } from "@/components/product/product-card";
import { PriceDisplay } from "@/components/product/price-display";
import { StockCount } from "@/components/product/stock-count";
import { POPULAR_SPOOL_LENGTHS_KM } from "@/lib/catalog-constants";

export async function CatalogCard({
  product,
  currency,
  vatRate,
  showPrice,
}: {
  product: CatalogProduct;
  currency: Currency;
  vatRate: number;
  /** False while prices are hidden (settings): shows "price on request" and sends no price to the browser. */
  showPrice: boolean;
}) {
  const t = await getTranslations("Availability");
  const badge =
    product.stockQty > 0
      ? { tone: "in-stock" as const, label: t("inStock") }
      : product.allowPreorder
        ? { tone: "preorder" as const, label: t("preorder") }
        : { tone: "neutral" as const, label: t("unavailable") };

  return (
    <ProductCard
      name={product.name}
      sku={product.sku}
      badge={badge}
      featured={product.lengthKm != null && POPULAR_SPOOL_LENGTHS_KM.includes(product.lengthKm)}
      media={
        product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-contain p-4"
          />
        ) : undefined
      }
      renderName={(name) => (
        <Link
          href={{ pathname: "/product/[slug]", params: { slug: product.slug } }}
          className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-sand-300"
        >
          {name}
        </Link>
      )}
      price={<PriceDisplay tiers={showPrice ? product.prices[currency] : []} currency={currency} vatRate={vatRate} />}
    >
      <StockCount stockQty={product.stockQty} type={product.type} />
      {product.shortDescription ? <p className="line-clamp-2 text-sm text-bone-300">{product.shortDescription}</p> : null}
    </ProductCard>
  );
}
