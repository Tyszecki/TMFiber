import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getTranslations } from "next-intl/server";
import { InfoPage, InfoSection } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getPublicSettings } from "@/lib/settings/public";
import { MessengerLinks } from "@/components/contact/messenger-links";
import { ContactForm } from "@/components/forms/contact-form";
import { shippableCountries } from "@/lib/countries";
import { turnstileSiteKey } from "@/lib/security/turnstile.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return pageMetadata({ title: t("contact"), href: "/contact" });
}

export default async function ContactPage() {
  const [t, tContact, tp, tf, tc, settings] = await Promise.all([
    getTranslations("Info.contact"),
    getTranslations("Contact"),
    getTranslations("Pages"),
    getTranslations("Footer"),
    getTranslations("Common"),
    getPublicSettings(),
  ]);
  const c = settings.company;
  const todo = `TODO – ${tc("todo")}`;
  // Empty company fields (e.g. no VAT number yet) are left out instead of showing a placeholder.
  const allRows: [string, React.ReactNode][] = [
    [tf("companyName"), c.legal_name],
    [tf("address"), c.address ? `${c.address.street}, ${c.address.postal_code} ${c.address.city}` : null],
    [tf("vatId"), c.vat_id],
    [tf("email"), c.email ? <a href={`mailto:${c.email}`} className="text-sand-400 underline underline-offset-4">{c.email}</a> : null],
    [
      tf("phone"),
      c.phones.length
        ? c.phones.map((p) => (
            <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="block font-mono text-sand-400 underline underline-offset-4">
              {p}
            </a>
          ))
        : todo,
    ],
  ];
  const rows = allRows.filter(([, value]) => value != null && value !== "");
  return (
    <InfoPage label="CONTACT // 01" title={tp("contact")} intro={t("intro")}>
      <InfoSection id="details" title={t("detailsTitle")}>
        <dl className="divide-y divide-graphite-700 rounded border border-graphite-700 bg-graphite-800 px-4">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-bone-300">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <MessengerLinks company={c} />
      </InfoSection>
      <InfoSection id="message" title={tContact("formTitle")}>
        <p>{tContact("formIntro")}</p>
        <ContactForm countries={shippableCountries(settings.allowedCountries)} turnstileSiteKey={turnstileSiteKey()} />
      </InfoSection>
      <InfoSection id="business" title={t("businessTitle")}>
        <p>{t("businessText")}</p>
        <Button asChild variant="secondary">
          <Link href="/wholesale">{t("businessCta")}</Link>
        </Button>
      </InfoSection>
    </InfoPage>
  );
}
