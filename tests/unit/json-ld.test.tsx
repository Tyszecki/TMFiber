import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { breadcrumbLd, JsonLd, productLd } from "@/lib/seo/json-ld";
import type { ProductDetail } from "@/lib/catalog/types";

const product = {
  id: "p", sku: "SP-25K", type: "spool", lengthKm: 25, weightKg: 2.5, stockQty: 0, allowPreorder: true, leadTimeOverride: null,
  sortOrder: 1, name: "Spool </script> 25 km", slug: "spool-25-km", shortDescription: "Spool", image: null,
  prices: { PLN: [{ minQty: 1, unitNet: 100000, compareAtNet: null }], EUR: [] },
  contentLocale: "en", slugs: {}, descriptionMd: null, inTheBox: null, seoTitle: null, seoDescription: null, specs: [],
  gpsr: {}, dimensionsMm: null, hsCode: null, images: [], documents: [], lowestPrice30d: { PLN: null, EUR: null },
} as unknown as ProductDetail;

describe("JSON-LD", () => {
  it("builds a Product with a pre-order Offer and gross price", () => {
    const ld = productLd(product, { url: "https://x/pl/produkt/a", currency: "PLN", vatRate: 23, brand: "TMFiber" });
    expect(ld.offers).toMatchObject({ price: "1230.00", priceCurrency: "PLN", availability: "https://schema.org/PreOrder" });
    expect(productLd(product, { url: "u", currency: "EUR", vatRate: 23, brand: "B" }).offers).toBeUndefined();
  });

  it("omits the Offer while prices are hidden", () => {
    expect(productLd(product, { url: "u", currency: "PLN", vatRate: 23, brand: "B", showPrice: false }).offers).toBeUndefined();
  });

  it("escapes < so data cannot break out of the script tag", () => {
    const html = renderToStaticMarkup(<JsonLd data={{ name: product.name }} />);
    expect(html).not.toContain("</script> 25");
    expect(html).toContain("\\u003c/script>");
  });

  it("numbers breadcrumb items", () => {
    expect(breadcrumbLd([{ name: "A", url: "a" }, { name: "B", url: "b" }]).itemListElement[1]).toEqual({
      "@type": "ListItem", position: 2, name: "B", item: "b",
    });
  });
});
