import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthPage } from "@/components/account/auth-page";
import { UpdatePasswordForm } from "@/components/account/auth-forms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("updatePasswordTitle"), robots: { index: false } };
}

export default async function UpdatePasswordPage() {
  const t = await getTranslations("Auth");
  return (
    <AuthPage title={t("updatePasswordTitle")}>
      <UpdatePasswordForm />
    </AuthPage>
  );
}
