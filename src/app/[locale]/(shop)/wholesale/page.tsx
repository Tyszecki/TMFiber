import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getLocale, getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { Suspense } from "react";
import { RfqForm, RfqFormFromQuery } from "@/components/forms/rfq-form";
import type { AppLocale } from "@/i18n/routing";
import { getCatalog } from "@/lib/catalog/queries";
import { shippableCountries } from "@/lib/countries";
import { turnstileSiteKey } from "@/lib/security/turnstile.server";
import { getPublicSettings } from "@/lib/settings/public";
import { showPrices } from "@/lib/settings/schema";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  const tw = await getTranslations("Wholesale");
  return pageMetadata({ title: t("wholesale"), description: tw("intro"), href: "/wholesale" });
}

export default async function WholesalePage() {
  const locale = (await getLocale()) as AppLocale;
  const [t, tw, tHome, catalog, settings] = await Promise.all([
    getTranslations("Pages"),
    getTranslations("Wholesale"),
    getTranslations("Home"),
    getCatalog(locale),
    getPublicSettings(),
  ]);
  const formProps = {
    products: catalog.map((p) => ({ sku: p.sku, name: p.name })),
    countries: shippableCountries(settings.allowedCountries),
    turnstileSiteKey: turnstileSiteKey(),
  };
  return (
    <Container className="grid gap-12 py-12 lg:grid-cols-[1fr_20rem]">
      <div>
        <TechLabel>B2B // RFQ</TechLabel>
        <h1 className="mt-2 mb-4">{t("wholesale")}</h1>
        <p className="mb-10 max-w-prose text-bone-300">{tw("intro")}</p>
        {/* The static shell has the empty form; the query-string prefill streams in on the client. */}
        <Suspense fallback={<RfqForm {...formProps} />}>
          <RfqFormFromQuery {...formProps} />
        </Suspense>
      </div>
      <aside className="h-fit rounded border border-signal-600 bg-graphite-800 p-5">
        <h2 className="mb-4 text-lg">{tHome("business.title")}</h2>
        <ul className="space-y-3 text-sm">
          {(["point1", "point2", "point3", "point4"] as const).map((k) => (
            <li key={k} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-signal-300" strokeWidth={1.5} aria-hidden />
              {tHome(k === "point1" && !showPrices(settings) ? "business.point1OnRequest" : `business.${k}`)}
            </li>
          ))}
        </ul>
      </aside>
    </Container>
  );
}
