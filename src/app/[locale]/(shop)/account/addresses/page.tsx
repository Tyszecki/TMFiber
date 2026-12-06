import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AccountShell, AccountSkeleton, requireUser } from "@/components/account/account-shell";
import { AddressForm } from "@/components/account/account-forms";
import { deleteAddressAction } from "@/lib/account/actions";
import { getMyAddresses } from "@/lib/account/queries.server";
import { shippableCountries } from "@/lib/countries";
import { getPublicSettings } from "@/lib/settings/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("navAddresses"), robots: { index: false } };
}

async function AddressesContent() {
  const user = await requireUser();
  const [t, addresses, settings] = await Promise.all([getTranslations("Account"), getMyAddresses(), getPublicSettings()]);
  return (
    <AccountShell user={user} active="/account/addresses" title={t("navAddresses")}>
      {addresses.length ? (
        <ul className="mb-10 grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="rounded border border-graphite-700 bg-graphite-800 p-4">
              <p className="tech-label">{a.kind === "billing" ? t("kindBilling") : t("kindShipping")}</p>
              <address className="mt-2 not-italic">
                {a.full_name}
                {a.company_name ? <>, {a.company_name}</> : null}
                <br />
                {a.street}, {a.postal_code} {a.city}, {a.country_code}
              </address>
              <form action={deleteAddressAction} className="mt-3">
                <input type="hidden" name="id" value={a.id} />
                <button type="submit" className="text-sm text-bone-300 underline underline-offset-4 hover:text-danger-text">
                  {t("deleteAddress")}
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-8 text-bone-300">{t("noAddresses")}</p>
      )}
      <h2 className="mb-4 text-xl">{t("addAddress")}</h2>
      <AddressForm countries={shippableCountries(settings.allowedCountries)} />
    </AccountShell>
  );
}

export default function AddressesPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AddressesContent />
    </Suspense>
  );
}
