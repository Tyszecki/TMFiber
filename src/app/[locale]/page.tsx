import { getTranslations } from "next-intl/server";
import { ArrowRight, Check, Clock, FileText, Globe, MessageSquare } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { SpoolPlaceholder } from "@/components/ui/spool-placeholder";
import { DEFAULT_LEAD_TIME_DAYS, POPULAR_SPOOL_LENGTHS_KM, SPOOL_LENGTHS_KM } from "@/lib/catalog-constants";
import { cn } from "@/lib/utils";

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

export default async function HomePage() {
  const t = await getTranslations("Home");
  // TODO(stage 2): read lead time from settings.lead_time_days
  const lead = DEFAULT_LEAD_TIME_DAYS;

  const benefits = [
    { icon: Clock, title: t("benefits.leadTimeTitle"), text: t("benefits.leadTimeText", lead) },
    { icon: FileText, title: t("benefits.invoiceTitle"), text: t("benefits.invoiceText") },
    { icon: Globe, title: t("benefits.shippingTitle"), text: t("benefits.shippingText") },
    { icon: MessageSquare, title: t("benefits.adviceTitle"), text: t("benefits.adviceText") },
  ];

  const steps = [
    { title: t("process.step1Title"), text: t("process.step1Text") },
    { title: t("process.step2Title"), text: t("process.step2Text") },
    { title: t("process.step3Title"), text: t("process.step3Text") },
  ];

  const faq = (["1", "2", "3", "4", "5", "6"] as const).map((n) => ({
    q: t(`faq.q${n}`),
    a: t(`faq.a${n}`, lead),
  }));

  return (
    <>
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
          <div className="mx-auto hidden w-full max-w-sm lg:block">
            <SpoolPlaceholder className="text-graphite-700" />
          </div>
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
                  <h3 className="text-base">{title}</h3>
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
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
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
                    aria-label={t("lengths.tileAction", { length })}
                  >
                    <span className="font-mono text-2xl text-bone-100 font-tabular">{length}</span>
                    <span className="tech-label mt-1">km</span>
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
        </Container>
      </section>

      {/* Process */}
      <section aria-labelledby="process-title" className="border-y border-graphite-700 bg-graphite-950 py-20">
        <Container>
          <SectionHeading id="process-title" label={t("process.label")} title={t("process.title")} />
          <ol className="grid gap-6 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="rounded border border-graphite-700 bg-graphite-900 p-6">
                <span className="tech-label">STEP // {String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3">{step.title}</h3>
                <p className="mt-3 text-bone-300">{step.text}</p>
              </li>
            ))}
          </ol>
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
                <span>{t(`business.${key}`)}</span>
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
