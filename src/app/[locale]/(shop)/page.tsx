import type { Metadata } from "next";
import type { CSSProperties } from "react";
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
import { FlightJourney, type JourneyCopy, type JourneyImage } from "@/components/home/flight-journey";
import { RevealObserver } from "@/components/home/reveal-observer";
import { getCatalog } from "@/lib/catalog/queries";
import h from "@/components/home/home.module.css";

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
  const locale = (await getLocale()) as AppLocale;
  const [t, settings, catalog] = await Promise.all([getTranslations("Home"), getPublicSettings(), getCatalog(locale)]);
  const lead = settings.leadTimeDays;

  const photo = (sku: string): JourneyImage => {
    const product = catalog.find((p) => p.sku === sku);
    return product?.image ? { url: product.image.url, alt: product.name } : null;
  };
  const stepKeys = ["ground", "spool", "sky", "range", "order"] as const;
  const journey: JourneyCopy = {
    label: t("hero.label"),
    title: t("hero.title"),
    subtitle: t("journey.subtitle"),
    ctaShop: t("hero.ctaShop"),
    ctaWholesale: t("hero.ctaWholesale"),
    ctaGuide: t("journey.ctaGuide"),
    hintStart: t("journey.hintStart"),
    hintStartSub: t("journey.hintStartSub"),
    hintNext: t("journey.hintNext"),
    hintNextSub: t.raw("journey.hintNextSub") as string,
    skip: t("journey.skip"),
    sceneLabel: t("journey.sceneLabel"),
    stepsLabel: t("journey.stepsLabel"),
    hud: {
      example: t("journey.hud.example"),
      distance: t("journey.hud.distance"),
      spool: t("journey.hud.spool"),
      link: t("journey.hud.link"),
      linkValue: t("journey.hud.linkValue"),
    },
    steps: stepKeys.map((key) => ({
      track: t(`journey.steps.${key}.track`),
      kicker: t(`journey.steps.${key}.kicker`),
      title: t(`journey.steps.${key}.title`),
      text: t(`journey.steps.${key}.text`),
      facts: (["fact1", "fact2", "fact3", "fact4"] as const).map((f) => t(`journey.steps.${key}.${f}`, lead)),
    })),
  };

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
      <FlightJourney copy={journey} images={{ ground: photo("MOD-GND"), spool: photo("SP-30K"), sky: photo("MOD-SKY") }} />
      <RevealObserver />

      {/* Lengths band */}
      <div className={h.band} aria-hidden>
        <div className={h.bandTrack}>
          {[0, 1].map((copyIndex) => (
            <span key={copyIndex}>
              {SPOOL_LENGTHS_KM.map((length) => (
                <span key={length} className={h.bandItem}>
                  {length}
                  <small>km</small>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Benefits bar */}
      <section aria-label={t("benefits.label")} className="border-b border-graphite-700 bg-graphite-950">
        <Container>
          <ul className="grid divide-graphite-700 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x">
            {benefits.map(({ icon: Icon, title, text }, i) => (
              <li key={title} data-reveal style={{ "--reveal-delay": i } as CSSProperties} className="flex gap-4 py-6 lg:px-6 lg:first:pl-0">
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
          <div data-reveal>
            <SectionHeading id="lengths-title" label={t("lengths.label")} title={t("lengths.title")} />
            <p className="-mt-6 mb-10 max-w-prose text-bone-300">{t("lengths.subtitle")}</p>
          </div>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {SPOOL_LENGTHS_KM.map((length, i) => {
              const popular = POPULAR_SPOOL_LENGTHS_KM.includes(length);
              const share = Math.max(0.03, length / SPOOL_LENGTHS_KM[SPOOL_LENGTHS_KM.length - 1]);
              return (
                <li key={length} data-reveal style={{ "--reveal-delay": i % 5, "--share": share } as CSSProperties}>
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
                    <span className={h.lengthBar} aria-hidden />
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
        <Container data-reveal>
          <WhyUs />
        </Container>
      </section>

      {/* Business */}
      <section aria-labelledby="business-title" className="py-20">
        <Container className="grid gap-10 lg:grid-cols-2">
          <div data-reveal>
            <SectionHeading id="business-title" label={t("business.label")} title={t("business.title")} />
            <p className="-mt-4 max-w-prose text-bone-300">{t("business.text")}</p>
            <Button asChild variant="secondary" className="mt-8">
              <Link href="/wholesale">{t("business.cta")}</Link>
            </Button>
          </div>
          <ul data-reveal style={{ "--reveal-delay": 1 } as CSSProperties} className="rounded border border-olive-600 bg-graphite-800 p-6">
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
        <Container className="max-w-4xl" data-reveal>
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
          <div data-reveal className="flex flex-col items-start justify-between gap-6 rounded border border-graphite-700 bg-graphite-800 p-8 md:flex-row md:items-center">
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
