import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { WithdrawalFlow } from "@/components/forms/withdrawal-flow";
import { turnstileSiteKey } from "@/lib/security/turnstile.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  const tw = await getTranslations("Withdrawal");
  return pageMetadata({ title: t("withdrawal"), description: tw("intro"), href: "/withdrawal" });
}

async function Flow({ searchParams }: { searchParams: PageProps<"/[locale]/withdrawal">["searchParams"] }) {
  const params = await searchParams;
  const order = typeof params.order === "string" && /^ZS-\d{4}-\d{6}$/i.test(params.order) ? params.order.toUpperCase() : "";
  return <WithdrawalFlow initialNumber={order} turnstileSiteKey={turnstileSiteKey()} />;
}

export default async function WithdrawalPage({ searchParams }: PageProps<"/[locale]/withdrawal">) {
  const t = await getTranslations("Pages");
  const tw = await getTranslations("Withdrawal");
  return (
    <Container className="max-w-3xl py-12">
      <TechLabel>EU 2023/2673</TechLabel>
      <h1 className="mt-2 mb-4">{t("withdrawal")}</h1>
      <p className="mb-2 max-w-prose text-bone-300">{tw("intro")}</p>
      <p className="mb-8 max-w-prose text-bone-300">{tw("whoCan")}</p>
      <Suspense fallback={<div className="h-48 rounded border border-graphite-700 bg-graphite-800" />}>
        <Flow searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
