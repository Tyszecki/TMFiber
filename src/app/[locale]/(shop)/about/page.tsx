import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getTranslations } from "next-intl/server";
import { InfoPage, InfoSection } from "@/components/layout/info-page";
import { Link } from "@/i18n/navigation";
import { WhyUs } from "@/components/home/why-us";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return pageMetadata({ title: t("about"), href: "/about" });
}

export default async function AboutPage() {
  const [t, tp, tc] = await Promise.all([getTranslations("Info.about"), getTranslations("Pages"), getTranslations("Common")]);
  return (
    <InfoPage label="ABOUT // TMF" title={tp("about")} intro={t("intro")}>
      <InfoSection id="offer" title={t("offerTitle")}>
        <p>{t("offerText")}</p>
        <p>
          <Link href="/shop" className="text-sand-400 underline underline-offset-4">
            {t("shopLink")}
          </Link>
        </p>
      </InfoSection>
      <section aria-labelledby="why-title" className="border-t border-graphite-700 pt-8">
        <WhyUs />
      </section>
      <InfoSection id="company" title={t("companyTitle")}>
        <p className="font-mono text-sm text-bone-300">TODO – {tc("todo")}</p>
      </InfoSection>
    </InfoPage>
  );
}
