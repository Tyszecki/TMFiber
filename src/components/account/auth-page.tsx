import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";

/** Narrow centered layout for sign-in / registration screens. */
export async function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  const t = await getTranslations("Auth");
  return (
    <Container className="max-w-md py-16">
      <TechLabel>{t("label")}</TechLabel>
      <h1 className="mt-2 mb-8 text-3xl">{title}</h1>
      {children}
    </Container>
  );
}
