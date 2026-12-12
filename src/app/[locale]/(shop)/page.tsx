import type { Metadata } from "next";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo/metadata";
import { ArrowRight, Check, Clock, FileText, Globe, MessageSquare } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { POPULAR_SPOOL_LENGTHS_KM, SPOOL_LENGTHS_KM } from "@/lib/catalog-constants";
import { getPublicSettings } from "@/lib/settings/public";
import { showPrices } from "@/lib/settings/schema";
import { JsonLd, organizationLd } from "@/lib/seo/json-ld";
import type { AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { WhyUs } from "@/components/home/why-us";

function SectionHeading({ label, title, id }: { label: string; title: string; id: string }) {
  return (
    <div className="mb-10">
      <TechLabel>{label}</TechLabel>
      <h2 id={id} className="mt-2">
        {title}
      </h2>
    </div>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({ href: "/" });
}

export default async function HomePage() {
  const t = await getTranslations("Home");
  const settings = await getPublicSettings();
  const lead = settings.leadTimeDays;
  const locale = (await getLocale()) as AppLocale;

  const benefits = [
    { icon: Clock, title: t("benefits.leadTimeTitle"), text: t("benefits.leadTimeText", lead) },
    { icon: FileText, title: t("benefits.invoiceTitle"), text: t("benefits.invoiceText") },
    { icon: Globe, title: t("benefits.shippingTitle"), text: t("benefits.shippingText") },
    { icon: MessageSquare, title: t("benefits.adviceTitle"), text: t("benefits.adviceText") },
  ];


  const faq = (["1", "2", "3", "4", "5", "6"] as const).map((n) => ({
    q: t(`faq.q${n}`),
    a: t(`faq.a${n}`, lead),
  }));

  return (
    <>
      <JsonLd data={organizationLd(settings.company, locale)} />
      {/* Hero */}
      <section aria-labelledby="hero-title" className="relative overflow-hidden border-b border-graphite-700">
        <div className="bg-tech-grid absolute inset-0 opacity-60" aria-hidden />
        <Container className="relative grid items-center gap-12 py-20 lg:grid-cols-[1.4fr_1fr] lg:py-28">
          <div>
            <TechLabel>{t("hero.label")}</TechLabel>
            <h1 id="hero-title" className="mt-4 max-w-[20ch]">
              {t("hero.title")}
            </h1>
            <p className="mt-6 max-w-prose text-lg text-bone-300">{t("hero.subtitle")}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/shop">
                  {t("hero.ctaShop")}
                  <ArrowRight strokeWidth={1.5} aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/wholesale">{t("hero.ctaWholesale")}</Link>
              </Button>
            </div>
          </div>
          <Link
            href={{ pathname: "/product/[slug]", params: { slug: "spool-case-tmfiber" } }}
            className="mx-auto block w-fit transition-transform duration-200 hover:-translate-y-1"
          >
            <Image
              src="/home/spool-case-olive.png"
              alt={t("hero.imageAlt")}
              width={559}
              height={1164}
              priority
              sizes="(min-width: 1024px) 14rem, 10rem"
              className="h-80 w-auto lg:h-[30rem]"
            />
          </Link>
        </Container>
      </section>

      {/* Benefits bar */}
      <section aria-label={t("benefits.label")} className="border-b border-graphite-700 bg-graphite-950">
        <Container>
          <ul className="grid divide-graphite-700 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x">
            {benefits.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 py-6 lg:px-6 lg:first:pl-0">
                <Icon className="mt-0.5 size-6 shrink-0 text-olive-300" strokeWidth={1.5} aria-hidden />
                <div>
                  <h2 className="text-base">{title}</h2>
                  <p className="mt-1 text-sm text-bone-300">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Length picker */}
      <section aria-labelledby="lengths-title" className="py-20">
        <Container>
          <SectionHeading id="lengths-title" label={t("lengths.label")} title={t("lengths.title")} />
          <p className="-mt-6 mb-10 max-w-prose text-bone-300">{t("lengths.subtitle")}</p>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {SPOOL_LENGTHS_KM.map((length) => {
              const popular = POPULAR_SPOOL_LENGTHS_KM.includes(length);
              return (
                <li key={length}>
                  <Link
                    href={{ pathname: "/shop", query: { length: String(length) } }}
                    className={cn(
                      "group flex h-full flex-col justify-between rounded border bg-graphite-800 p-3 transition-colors duration-150 hover:border-olive-500",
                      popular ? "border-olive-600" : "border-graphite-700",
                    )}
                  >
                    <span className="sr-only">{t("lengths.tileAction", { length })}</span>
                    <span className="font-mono text-2xl text-bone-100 font-tabular" aria-hidden>{length}</span>
                    <span className="tech-label mt-1" aria-hidden>km</span>
                    {popular ? (
                      <span className="mt-3 font-mono text-[0.7rem] uppercase tracking-[0.06em] text-olive-300">
                        {t("lengths.popular")}
                      </span>
                    ) : (
                      <span className="mt-3 h-[1.1rem]" aria-hidden />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-6">
            <Link href="/spool-guide" className="inline-flex items-center gap-2 text-sand-400 underline underline-offset-4">
              {t("lengths.guideLink")}
              <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
            </Link>
          </p>
        </Container>
      </section>


      {/* Why TMFiber */}
      <section aria-labelledby="why-title" className="border-y border-graphite-700 bg-graphite-950 py-20">
        <Container>
          <WhyUs />
        </Container>
      </section>

      {/* Business */}
      <section aria-labelledby="business-title" className="py-20">
        <Container className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading id="business-title" label={t("business.label")} title={t("business.title")} />
            <p className="-mt-4 max-w-prose text-bone-300">{t("business.text")}</p>
            <Button asChild variant="secondary" className="mt-8">
              <Link href="/wholesale">{t("business.cta")}</Link>
            </Button>
          </div>
          <ul className="rounded border border-olive-600 bg-graphite-800 p-6">
            {(["point1", "point2", "point3", "point4"] as const).map((key) => (
              <li key={key} className="flex gap-3 border-b border-graphite-700 py-3 last:border-b-0">
                <Check className="mt-1 size-4 shrink-0 text-olive-300" strokeWidth={1.5} aria-hidden />
                <span>{t(key === "point1" && !showPrices(settings) ? "business.point1OnRequest" : `business.${key}`)}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-title" className="border-t border-graphite-700 py-20">
        <Container className="max-w-4xl">
          <SectionHeading id="faq-title" label={t("faq.label")} title={t("faq.title")} />
          <div className="divide-y divide-graphite-700 border-y border-graphite-700">
            {faq.map((item) => (
              <details key={item.q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded py-4 font-medium text-bone-100 hover:text-sand-300 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span
                    aria-hidden
                    className="font-mono text-sand-400 transition-transform duration-150 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-prose pb-5 text-bone-300">{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* Contact */}
      <section aria-labelledby="contact-title" className="pb-4">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded border border-graphite-700 bg-graphite-800 p-8 md:flex-row md:items-center">
            <div>
              <TechLabel>{t("contact.label")}</TechLabel>
              <h2 id="contact-title" className="mt-2">
                {t("contact.title")}
              </h2>
              <p className="mt-3 max-w-prose text-bone-300">{t("contact.text")}</p>
            </div>
            <Button asChild variant="secondary">
              <Link href="/contact">{t("contact.ctaContact")}</Link>
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
