import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";

/** Fallback 404 outside the storefront layout (e.g. the admin area for non-admins). */
export default async function NotFound() {
  const t = await getTranslations("NotFound");
  const tCommon = await getTranslations("Common");
  return (
    <Container className="py-24">
      <TechLabel>ERR // 404</TechLabel>
      <h1 className="mt-3">{t("title")}</h1>
      <p className="mt-4 max-w-prose text-bone-300">{t("text")}</p>
      <Button asChild className="mt-8">
        <Link href="/">{tCommon("backHome")}</Link>
      </Button>
    </Container>
  );
}
