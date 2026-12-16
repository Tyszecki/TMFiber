import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { cacheLife } from "next/cache";
import { Link } from "@/i18n/navigation";
import type { AppPathname } from "@/i18n/routing";
import { BRAND_NAME } from "@/lib/brand";
import { getPublicSettings } from "@/lib/settings/public";
import { Container } from "@/components/ui/container";
import { MessengerLinks } from "@/components/contact/messenger-links";
import { CookieSettingsButton } from "@/components/analytics/google-analytics";
import { gaMeasurementId } from "@/lib/analytics/consent";

const GA_ENABLED = gaMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID) !== null;

async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

const INFO_LINKS = [
  { href: "/spool-guide", key: "spoolGuide" },
  { href: "/guides", key: "guides" },
  { href: "/shipping-and-payment", key: "shipping" },
  { href: "/returns-and-complaints", key: "returns" },
  { href: "/faq", key: "faq" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
  { href: "/wholesale", key: "wholesale" },
] as const satisfies ReadonlyArray<{ href: AppPathname; key: string }>;

const LEGAL_LINKS = [
  { href: "/terms", key: "terms" },
  { href: "/privacy", key: "privacy" },
  { href: "/cookies", key: "cookies" },
  { href: "/documents", key: "documents" },
] as const satisfies ReadonlyArray<{ href: AppPathname; key: string }>;

export async function Footer() {
  const t = await getTranslations("Footer");
  const tPages = await getTranslations("Pages");
  const tCommon = await getTranslations("Common");
  const year = await getCurrentYear();
  const { company } = await getPublicSettings();
  const address = company.address
    ? `${company.address.street}, ${company.address.postal_code} ${company.address.city}`
    : null;
  const todo = `TODO – ${tCommon("todo")}`;

  const companyRows = [
    { label: t("companyName"), value: company.legal_name },
    { label: t("address"), value: address },
    { label: t("vatId"), value: company.vat_id },
    { label: t("email"), value: company.email },
  ].filter((row) => row.value); // empty fields (e.g. no VAT number yet) are not shown

  return (
    <footer className="mt-24 border-t border-graphite-700 bg-graphite-950 text-sm">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <section aria-labelledby="footer-company">
          <h2 id="footer-company" className="tech-label mb-4">
            {t("companyHeading")}
          </h2>
          <Image src="/brand/tmfiber-logo.png" alt={BRAND_NAME} width={1030} height={382} className="mb-4 h-16 w-auto" />
          <dl className="space-y-1 text-bone-300">
            {companyRows.map((row) => (
              <div key={row.label}>
                <dt className="sr-only">{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
            <div>
              <dt className="sr-only">{t("phone")}</dt>
              {company.phones.length ? (
                company.phones.map((phone) => (
                  <dd key={phone}>
                    <a href={`tel:${phone.replace(/\s/g, "")}`}
                      className="inline-flex min-h-6 items-center font-mono whitespace-nowrap text-bone-100 hover:text-sand-400"
                    >
                      {phone}
                    </a>
                  </dd>
                ))
              ) : (
                <dd className="font-mono text-xs">{`${t("phone")}: ${todo}`}</dd>
              )}
            </div>
          </dl>
          <MessengerLinks company={company} compact className="mt-3" />
        </section>

        <nav aria-labelledby="footer-info">
          <h2 id="footer-info" className="tech-label mb-4">
            {t("infoHeading")}
          </h2>
          <ul className="space-y-2">
            {INFO_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-bone-100 hover:text-sand-400">
                  {tPages(l.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-legal">
          <h2 id="footer-legal" className="tech-label mb-4">
            {t("legalHeading")}
          </h2>
          <ul className="space-y-2">
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-bone-100 hover:text-sand-400">
                  {tPages(l.key)}
                </Link>
              </li>
            ))}
            {GA_ENABLED ? (
              <li>
                <CookieSettingsButton className="cursor-pointer text-left text-bone-100 hover:text-sand-400" />
              </li>
            ) : null}
            <li className="pt-2">
              {/* Required by Directive (EU) 2023/2673: a clearly visible withdrawal function. */}
              <Link
                href="/withdrawal"
                className="inline-flex rounded border border-sand-400 px-3 py-1.5 font-medium text-sand-400 hover:border-sand-300 hover:text-sand-300"
              >
                {t("withdraw")}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="space-y-6">
          <section aria-labelledby="footer-payment">
            <h2 id="footer-payment" className="tech-label mb-3">
              {t("paymentHeading")}
            </h2>
            <p className="text-bone-300">{t("paymentMethods")}</p>
          </section>
          <section aria-labelledby="footer-shipping">
            <h2 id="footer-shipping" className="tech-label mb-3">
              {t("shippingHeading")}
            </h2>
            <p className="text-bone-300">{t("shippingCountries")}</p>
          </section>
        </div>
      </Container>
      <div className="border-t border-graphite-800">
        <Container className="py-5 text-xs text-bone-300">{t("rights", { year, brand: BRAND_NAME })}</Container>
      </div>
    </footer>
  );
}
