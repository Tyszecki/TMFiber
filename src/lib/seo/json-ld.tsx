import type { AppLocale } from "@/i18n/routing";
import { BRAND_NAME, SITE_URL } from "@/lib/brand";
import type { ProductDetail } from "@/lib/catalog/types";
import { grossFromNet, toMajor, type Currency } from "@/lib/pricing/money";
import { baseTier } from "@/lib/pricing/tiers";
import type { CompanySettings } from "@/lib/settings/schema";

/** Renders schema.org data; "<" is escaped so the JSON can never close the script tag. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function organizationLd(company: CompanySettings, locale: AppLocale) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.legal_name || company.brand_name,
    brand: { "@type": "Brand", name: company.brand_name || BRAND_NAME },
    url: `${SITE_URL}/${locale}`,
    ...(company.email ? { email: company.email } : {}),
    ...(company.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: company.address.street,
            postalCode: company.address.postal_code,
            addressLocality: company.address.city,
            addressCountry: company.address.country,
          },
        }
      : {}),
    ...(company.vat_id ? { vatID: company.vat_id } : {}),
    contactPoint: company.phones.map((telephone) => ({ "@type": "ContactPoint", telephone, contactType: "customer service" })),
  };
}

export function breadcrumbLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
  };
}

/** Guide article (schema.org Article); publisher is the brand, no invented authors. */
export function articleLd(a: { title: string; description: string; url: string; updated: string; locale: string; brand: string }) {
  const publisher = { "@type": "Organization", name: a.brand, url: SITE_URL };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    url: a.url,
    mainEntityOfPage: a.url,
    inLanguage: a.locale,
    dateModified: a.updated,
    author: publisher,
    publisher,
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
}

/** Product with an Offer: consumer gross price in the locale's currency, InStock / PreOrder / OutOfStock. */
export function productLd(
  p: ProductDetail,
  opts: { url: string; currency: Currency; vatRate: number; brand: string; showPrice?: boolean },
) {
  // Hidden prices (settings) → no Offer at all, so no price reaches search engines.
  const tier = opts.showPrice === false ? null : baseTier(p.prices[opts.currency]);
  const availability =
    p.stockQty > 0 ? "https://schema.org/InStock" : p.allowPreorder ? "https://schema.org/PreOrder" : "https://schema.org/OutOfStock";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    mpn: p.gpsr.model_id || p.sku,
    description: p.shortDescription ?? undefined,
    image: p.images.map((i) => i.url),
    brand: { "@type": "Brand", name: opts.brand },
    url: opts.url,
    ...(tier
      ? {
          offers: {
            "@type": "Offer",
            url: opts.url,
            priceCurrency: opts.currency,
            price: toMajor(grossFromNet(tier.unitNet, opts.vatRate)).toFixed(2),
            availability,
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "Organization", name: opts.brand },
          },
        }
      : {}),
  };
}
