import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AccountShell, AccountSkeleton, requireUser } from "@/components/account/account-shell";
import { DeleteAccountForm } from "@/components/account/account-forms";
import { Button } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("navPrivacy"), robots: { index: false } };
}

async function PrivacyContent() {
  const user = await requireUser();
  const t = await getTranslations("Account");
  return (
    <AccountShell user={user} active="/account/privacy" title={t("navPrivacy")}>
      <section className="mb-10 max-w-xl">
        <h2 className="mb-3 text-xl">{t("exportTitle")}</h2>
        <p className="mb-4 text-bone-300">{t("exportInfo")}</p>
        <Button asChild variant="secondary">
          <a href="/api/account/export" download>
            {t("exportButton")}
          </a>
        </Button>
      </section>
      <section>
        <h2 className="mb-3 text-xl">{t("deleteTitle")}</h2>
        <DeleteAccountForm />
      </section>
    </AccountShell>
  );
}

export default function PrivacyPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <PrivacyContent />
    </Suspense>
  );
}
