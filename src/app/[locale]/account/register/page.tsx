import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthPage } from "@/components/account/auth-page";
import { RegisterForm } from "@/components/account/auth-forms";
import { turnstileSiteKey } from "@/lib/security/turnstile.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("registerTitle"), robots: { index: false } };
}

export default async function RegisterPage() {
  const t = await getTranslations("Auth");
  return (
    <AuthPage title={t("registerTitle")}>
      <RegisterForm turnstileSiteKey={turnstileSiteKey()} />
    </AuthPage>
  );
}
