import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import type { PageTitleKey } from "@/lib/messages";

type PageKey = PageTitleKey;

/** Temporary page body for sections built in later stages. */
export async function ComingSoon({ page }: { page: PageKey }) {
  const t = await getTranslations("Pages");
  const tCommon = await getTranslations("Common");
  return (
    <Container className="py-20">
      <TechLabel>WIP // —</TechLabel>
      <h1 className="mt-3">{t(page)}</h1>
      <h2 className="mt-8 text-xl">{tCommon("comingSoonTitle")}</h2>
      <p className="mt-3 max-w-prose text-bone-300">{tCommon("comingSoonText")}</p>
      <Button asChild variant="secondary" className="mt-8">
        <Link href="/">{tCommon("backHome")}</Link>
      </Button>
    </Container>
  );
}

export function comingSoonMetadata(page: PageKey) {
  return async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Pages");
    return { title: t(page), robots: { index: false } };
  };
}
