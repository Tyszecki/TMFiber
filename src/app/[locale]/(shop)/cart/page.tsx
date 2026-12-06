import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { CartView } from "@/components/cart/cart-view";
import { SalesSoon } from "@/components/shop/sales-soon";
import { getPublicSettings } from "@/lib/settings/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("cart"), robots: { index: false } };
}

export default async function CartPage() {
  const [t, settings] = await Promise.all([getTranslations("Pages"), getPublicSettings()]);
  return (
    <Container className="py-12">
      <h1 className="mb-8">{t("cart")}</h1>
      {settings.salesEnabled ? <CartView /> : <SalesSoon />}
    </Container>
  );
}
