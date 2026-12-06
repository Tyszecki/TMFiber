import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { InfoPage, InfoSection } from "@/components/layout/info-page";
import { Link } from "@/i18n/navigation";
import { EU_COUNTRIES, NATO_NON_EU_COUNTRIES } from "@/lib/countries";
import { defaultCurrencyForLocale, toMajor } from "@/lib/pricing/money";
import type { AppLocale } from "@/i18n/routing";
import { getPublicSettings } from "@/lib/settings/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return pageMetadata({ title: t("shipping"), href: "/shipping-and-payment" });
}

export default async function ShippingPage() {
  const locale = (await getLocale()) as AppLocale;
  const [t, tp, format, settings] = await Promise.all([
    getTranslations("Info.shipping"),
    getTranslations("Pages"),
    getFormatter(),
    getPublicSettings(),
  ]);
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const list = (codes: readonly string[]) =>
    [...codes].map((c) => names.of(c) ?? c).sort((a, b) => a.localeCompare(b, locale)).join(", ");
  const currency = defaultCurrencyForLocale(locale);
  const rates = settings.shipping?.rates && !settings.shipping.is_test_data ? settings.shipping.rates : null;

  return (
    <InfoPage label="LOGISTICS // 01" title={tp("shipping")} intro={t("intro")}>
      <InfoSection id="countries" title={t("countriesTitle")}>
        <p>{t("countriesEu", { list: list(EU_COUNTRIES) })}</p>
        <p>{t("countriesOther", { list: list(["UA", ...NATO_NON_EU_COUNTRIES]) })}</p>
        <p className="text-bone-300">{t("countriesBlocked")}</p>
      </InfoSection>
      <InfoSection id="lead-time" title={t("leadTitle")}>
        <p>{t("leadInStock")}</p>
        <p>{t("leadPreorder", settings.leadTimeDays)}</p>
      </InfoSection>
      <InfoSection id="costs" title={t("costsTitle")}>
        {rates ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-graphite-700 text-left text-bone-300">
                <th className="py-2 font-normal">{t("zone")}</th>
                <th className="py-2 font-normal">{t("weightUpTo")}</th>
                <th className="py-2 text-right font-normal">{t("priceNet")}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(rates).flatMap(([zone, brackets]) =>
                brackets.map((b) => (
                  <tr key={`${zone}-${b.max_weight_kg}`} className="border-b border-graphite-700">
                    <td className="py-2">{list(settings.shipping?.zones[zone] ?? [zone])}</td>
                    <td className="py-2 font-mono">{format.number(b.max_weight_kg)} kg</td>
                    <td className="py-2 text-right font-mono">
                      {b.net[currency] != null ? format.number(toMajor(b.net[currency]!), { style: "currency", currency }) : "—"}
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        ) : (
          <p>{t("costsCalculated")}</p>
        )}
      </InfoSection>
      <InfoSection id="payments" title={t("paymentsTitle")}>
        <p>{t("paymentsOnline")}</p>
        <p>{t("paymentsTransfer")}</p>
      </InfoSection>
      <InfoSection id="invoices" title={t("invoicesTitle")}>
        <p>{t("invoicesText")}</p>
        <p>{t("invoicesEu")}</p>
        <p>{t("invoicesExport")}</p>
        <p>
          <Link href="/wholesale" className="text-sand-400 underline underline-offset-4">
            {t("wholesaleLink")}
          </Link>
        </p>
      </InfoSection>
    </InfoPage>
  );
}
