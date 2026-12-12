import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getTranslations } from "next-intl/server";
import { InfoPage, InfoSection } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getPublicSettings } from "@/lib/settings/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return pageMetadata({ title: t("returns"), href: "/returns-and-complaints" });
}

export default async function ReturnsPage() {
  const [t, tp, tc, settings] = await Promise.all([
    getTranslations("Info.returns"),
    getTranslations("Pages"),
    getTranslations("Common"),
    getPublicSettings(),
  ]);
  const ret = settings.returnAddress;
  const complaintsEmail = settings.company.complaints_email || settings.company.email;
  return (
    <InfoPage label="RMA // 01" title={tp("returns")}>
      <InfoSection id="withdrawal" title={t("withdrawalTitle")}>
        <p>{t("withdrawalText")}</p>
        <Button asChild variant="secondary">
          <Link href="/withdrawal">{t("withdrawalCta")}</Link>
        </Button>
      </InfoSection>
      <InfoSection id="return-address" title={t("addressTitle")}>
        {ret ? (
          <address className="not-italic">
            {ret.name}
            <br />
            {ret.address}
            <br />
            {ret.contact}
          </address>
        ) : (
          <p className="font-mono text-sm text-bone-300">TODO – {tc("todo")}</p>
        )}
      </InfoSection>
      <InfoSection id="complaints" title={t("complaintsTitle")}>
        <p>{t("complaintsText")}</p>
        {complaintsEmail ? (
          <p>
            {t("complaintsEmail")}{" "}
            <a href={`mailto:${complaintsEmail}`} className="text-sand-400 underline underline-offset-4">
              {complaintsEmail}
            </a>
          </p>
        ) : (
          <p className="font-mono text-sm text-bone-300">TODO – {tc("todo")}</p>
        )}
      </InfoSection>
    </InfoPage>
  );
}
