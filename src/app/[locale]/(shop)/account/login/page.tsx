import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthPage } from "@/components/account/auth-page";
import { LoginForm } from "@/components/account/auth-forms";
import { turnstileSiteKey } from "@/lib/security/turnstile.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("signInTitle"), robots: { index: false } };
}

export default async function LoginPage() {
  const t = await getTranslations("Auth");
  return (
    <AuthPage title={t("signInTitle")}>
      <LoginForm turnstileSiteKey={turnstileSiteKey()} />
    </AuthPage>
  );
}
