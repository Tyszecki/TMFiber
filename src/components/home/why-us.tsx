import { getTranslations } from "next-intl/server";
import { FileText, Gauge, Handshake, ListChecks, PackageCheck } from "lucide-react";
import { TechLabel } from "@/components/ui/tech-label";

const POINTS = [
  { key: "madeInPoland", Icon: PackageCheck },
  { key: "polishCompany", Icon: Handshake },
  { key: "invoice", Icon: FileText },
  { key: "tested", Icon: Gauge },
  { key: "clearTerms", Icon: ListChecks },
] as const;

/** "Why TMFiber" – Polish company, contract, invoice, quality control and dispatch from Poland (texts in the WhyUs messages). */
export async function WhyUs({ headingId = "why-title" }: { headingId?: string }) {
  const t = await getTranslations("WhyUs");
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <TechLabel>{t("label")}</TechLabel>
        <h2 id={headingId} className="mt-2">
          {t("title")}
        </h2>
        <p className="mt-4 max-w-prose text-bone-300">{t("intro")}</p>
      </div>
      <ul className="grid gap-px overflow-hidden rounded border border-graphite-700 bg-graphite-700 sm:grid-cols-2">
        {POINTS.map(({ key, Icon }) => (
          <li key={key} className="flex gap-4 bg-graphite-800 p-5 last:sm:col-span-2">
            <Icon className="mt-0.5 size-6 shrink-0 text-signal-300" strokeWidth={1.5} aria-hidden />
            <div>
              <h3 className="text-base">{t(`${key}.title`)}</h3>
              <p className="mt-1 text-sm text-bone-300">{t(`${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
