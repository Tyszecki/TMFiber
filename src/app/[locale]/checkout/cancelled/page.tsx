import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { loadOrder } from "@/lib/orders/load.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("checkoutCancelled"), robots: { index: false, follow: false } };
}

async function CancelledText({ searchParams }: { searchParams: PageProps<"/[locale]/checkout/cancelled">["searchParams"] }) {
  const t = await getTranslations("CheckoutResult");
  const params = await searchParams;
  const id = typeof params.order === "string" && /^[0-9a-f-]{36}$/i.test(params.order) ? params.order : null;
  const order = id ? await loadOrder({ id }) : null;
  return (
    <p className="max-w-prose text-bone-300">
      {order ? t("cancelledText", { number: order.number }) : t("cancelledGeneric")}
    </p>
  );
}

export default async function CancelledPage({ searchParams }: PageProps<"/[locale]/checkout/cancelled">) {
  const t = await getTranslations("CheckoutResult");
  return (
    <Container className="py-12">
      <h1 className="mb-6">{t("cancelledTitle")}</h1>
      <Suspense fallback={<p className="text-bone-300">{t("cancelledGeneric")}</p>}>
        <CancelledText searchParams={searchParams} />
      </Suspense>
      <Button asChild className="mt-8">
        <Link href="/cart">{t("backToCart")}</Link>
      </Button>
    </Container>
  );
}
