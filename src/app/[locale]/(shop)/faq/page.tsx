import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getTranslations } from "next-intl/server";
import { InfoPage } from "@/components/layout/info-page";
import { getPublicSettings } from "@/lib/settings/public";
import { faqLd, JsonLd } from "@/lib/seo/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return pageMetadata({ title: t("faq"), href: "/faq" });
}

export default async function FaqPage() {
  const [t, tp, settings] = await Promise.all([getTranslations("Home.faq"), getTranslations("Pages"), getPublicSettings()]);
  const lead = settings.leadTimeDays;
  const items = (["1", "2", "3", "4", "5", "6"] as const).map((n) => ({ q: t(`q${n}`), a: t(`a${n}`, lead) }));
  return (
    <InfoPage label="FAQ // 01" title={tp("faq")}>
      <JsonLd data={faqLd(items)} />
      <dl className="divide-y divide-graphite-700 border-y border-graphite-700">
        {items.map((item) => (
          <div key={item.q} className="py-5">
            <dt className="font-medium">{item.q}</dt>
            <dd className="mt-2 max-w-prose text-bone-300">{item.a}</dd>
          </div>
        ))}
      </dl>
    </InfoPage>
  );
}
