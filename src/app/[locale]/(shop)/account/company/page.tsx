import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AccountShell, AccountSkeleton, requireUser } from "@/components/account/account-shell";
import { ProfileForm } from "@/components/account/account-forms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("navProfile"), robots: { index: false } };
}

async function ProfileContent() {
  const user = await requireUser();
  const t = await getTranslations("Account");
  const p = user.profile;
  return (
    <AccountShell user={user} active="/account/company" title={t("navProfile")}>
      <ProfileForm
        profile={{
          full_name: p?.full_name ?? null,
          phone: p?.phone ?? null,
          customer_type: p?.customer_type ?? "consumer",
          company_name: p?.company_name ?? null,
          vat_id: p?.vat_id ?? null,
          preferred_locale: p?.preferred_locale ?? "pl",
        }}
      />
    </AccountShell>
  );
}

export default function CompanyPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
