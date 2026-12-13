import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { SpecTable } from "@/components/ui/spec-table";
import { TechLabel } from "@/components/ui/tech-label";
import { ProductCard } from "@/components/product/product-card";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const COLOR_TOKENS = [
  ["graphite-950", "#07080A"],
  ["graphite-900", "#07080A"],
  ["graphite-800", "#0F1216"],
  ["graphite-700", "#252B32"],
  ["signal-600", "#1D4B55"],
  ["signal-500", "#2B7D8C"],
  ["signal-300", "#7FDCEC"],
  ["sand-400", "#C8B27A"],
  ["sand-300", "#D9C89D"],
  ["bone-100", "#E9ECEF"],
  ["bone-300", "#9AA1A9"],
  ["paper-50", "#F4F1EA"],
  ["ink-900", "#0B0D10"],
  ["success", "#6E9A45"],
  ["warning", "#C99A2E"],
  ["danger", "#C0533A"],
  ["info", "#5B8799"],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-graphite-700 py-10">
      <h2 className="mb-6">{title}</h2>
      {children}
    </section>
  );
}

/** Development-only page that showcases design tokens and UI components. */
export default async function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound();

  const t = await getTranslations("Styleguide");
  const tCommon = await getTranslations("Common");
  const format = await getFormatter();
  const price = format.number(129900 / 100, { style: "currency", currency: "PLN" });

  return (
    <Container className="py-12">
      <TechLabel>DEV // STYLEGUIDE</TechLabel>
      <h1 className="mt-2">{t("title")}</h1>
      <p className="mt-4 max-w-prose text-bone-300">{t("intro")}</p>

      <Section title={t("typography")}>
        <div className="space-y-4">
          <h1>H1 Oswald 600</h1>
          <h2>H2 Oswald 600</h2>
          <h3>H3 Oswald 500</h3>
          <h4>H4 Oswald 500</h4>
          <p className="max-w-prose">{t("sampleText")}</p>
          <p className="font-mono font-tabular">SP-25K · ZS-2026-000123 · 1 299,00 PLN</p>
          <TechLabel>SPEC // 01</TechLabel>
        </div>
      </Section>

      <Section title={t("colors")}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {COLOR_TOKENS.map(([name, hex]) => (
            <li key={name} className="rounded border border-graphite-700 bg-graphite-800">
              <div className="h-16 rounded-t" style={{ backgroundColor: hex }} />
              <div className="p-2">
                <p className="font-mono text-xs">{name}</p>
                <p className="font-mono text-xs text-bone-300">{hex}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("buttons")}>
        <div className="flex flex-wrap gap-3">
          <Button>{t("samplePrimary")}</Button>
          <Button variant="secondary">{t("sampleSecondary")}</Button>
          <Button variant="ghost">{t("sampleGhost")}</Button>
          <Button disabled>{t("samplePrimary")}</Button>
        </div>
      </Section>

      <Section title={t("forms")}>
        <div className="grid max-w-md gap-6">
          <div>
            <Label htmlFor="sg-email">{t("sampleLabel")}</Label>
            <Input id="sg-email" type="email" aria-describedby="sg-email-hint" />
            <FieldHint id="sg-email-hint">{t("sampleHint")}</FieldHint>
          </div>
          <div>
            <Label htmlFor="sg-email-err">{t("sampleLabel")}</Label>
            <Input id="sg-email-err" type="email" aria-invalid defaultValue="abc@" aria-describedby="sg-email-err-msg" />
            <FieldError id="sg-email-err-msg">{t("sampleError")}</FieldError>
          </div>
        </div>
      </Section>

      <Section title={t("badges")}>
        <div className="flex flex-wrap gap-3">
          <Badge tone="in-stock">{tCommon("inStock")}</Badge>
          <Badge tone="preorder">{tCommon("preorder")}</Badge>
          <Badge tone="business">{tCommon("forBusiness")}</Badge>
        </div>
      </Section>

      <Section title={t("productCard")}>
        <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
          <ProductCard
            name={t("sampleProduct")}
            sku="SP-25K"
            price={<p className="font-mono text-xl font-tabular">{price}</p>}
            badge={{ tone: "preorder", label: tCommon("preorder") }}
            featured
          >
            <Button className="mt-2 w-full">{t("samplePrimary")}</Button>
          </ProductCard>
          <ProductCard
            name={t("sampleProduct")}
            sku="SP-30K"
            price={<p className="font-mono text-xl font-tabular">{price}</p>}
            badge={{ tone: "in-stock", label: tCommon("inStock") }}
          />
        </div>
      </Section>

      <Section title={t("specTable")}>
        <div className="max-w-xl rounded border border-graphite-700 bg-graphite-800 px-4">
          <SpecTable
            rows={[
              { label: t("sampleSpecLength"), value: "25 km" },
              { label: t("sampleSpecFiber"), value: "TODO" },
              { label: t("sampleSpecWeight"), value: "TODO" },
            ]}
          />
        </div>
      </Section>
    </Container>
  );
}
