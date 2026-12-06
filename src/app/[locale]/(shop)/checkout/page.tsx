import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { shippableCountries } from "@/lib/countries";
import { isCheckoutBlocked } from "@/lib/orders/go-live.server";
import { getPublicSettings } from "@/lib/settings/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("checkout"), robots: { index: false, follow: false } };
}

async function CheckoutContent({ searchParams }: { searchParams: PageProps<"/[locale]/checkout">["searchParams"] }) {
  const t = await getTranslations("Checkout");
  const [params, settings, blocked] = await Promise.all([searchParams, getPublicSettings(), isCheckoutBlocked()]);

  if (blocked) {
    return (
      <div className="rounded border border-warning/60 bg-graphite-800 p-8">
        <h2 className="text-xl">{t("disabledTitle")}</h2>
        <p className="mt-3 text-bone-300">{t("disabledText")}</p>
      </div>
    );
  }

  const product = typeof params.product === "string" ? params.product : null;
  const qty = Number(typeof params.qty === "string" ? params.qty : 1);
  const buyNow =
    product && /^[0-9a-f-]{36}$/i.test(product) && Number.isInteger(qty) && qty >= 1 && qty <= 9999
      ? { productId: product, qty }
      : null;

  return <CheckoutForm countries={shippableCountries(settings.allowedCountries)} buyNow={buyNow} />;
}

export default async function CheckoutPage({ searchParams }: PageProps<"/[locale]/checkout">) {
  const t = await getTranslations("Pages");
  const tCheckout = await getTranslations("Checkout");
  return (
    <Container className="py-12">
      <h1 className="mb-10">{t("checkout")}</h1>
      <Suspense fallback={<div aria-busy="true" aria-label={tCheckout("loading")} className="h-96 rounded border border-graphite-700 bg-graphite-800" />}>
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
