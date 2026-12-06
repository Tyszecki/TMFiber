import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthPage } from "@/components/account/auth-page";
import { ResetPasswordForm } from "@/components/account/auth-forms";
import { turnstileSiteKey } from "@/lib/security/turnstile.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("resetTitle"), robots: { index: false } };
}

export default async function ResetPasswordPage() {
  const t = await getTranslations("Auth");
  return (
    <AuthPage title={t("resetTitle")}>
      <ResetPasswordForm turnstileSiteKey={turnstileSiteKey()} />
    </AuthPage>
  );
}
