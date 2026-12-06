"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useId, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label } from "@/components/ui/input";
import { routing } from "@/i18n/routing";
import { LOCALE_ENDONYMS } from "@/i18n/locale-names";
import { addAddressAction, deleteAccountAction, saveProfileAction, type FormState } from "@/lib/account/actions";

const initial: FormState = { status: "idle" };

function Feedback({ state }: { state: FormState }) {
  const t = useTranslations("Account");
  if (state.status === "saved") return <p role="status" className="text-sm text-success-text">{t("saved")}</p>;
  if (state.status === "error")
    return (
      <p role="alert" className="text-sm text-danger-text">
        {t(state.error === "confirm" ? "deleteConfirmMismatch" : "saveError")}
      </p>
    );
  return null;
}

function F(props: { name: string; label: string; defaultValue?: string | null; type?: string; required?: boolean; autoComplete?: string }) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{props.label}</Label>
      <Input id={id} name={props.name} type={props.type ?? "text"} defaultValue={props.defaultValue ?? ""} required={props.required} autoComplete={props.autoComplete} />
    </div>
  );
}

function selectClass() {
  return "h-11 w-full rounded border border-graphite-700 bg-graphite-950 px-3 text-bone-100 focus-visible:border-sand-400";
}

export function ProfileForm({ profile }: { profile: Record<string, string | null> }) {
  const t = useTranslations("Account");
  const tc = useTranslations("Checkout");
  const id = useId();
  const [state, action, pending] = useActionState(saveProfileAction, initial);
  return (
    <form action={action} className="grid max-w-xl gap-4">
      <F name="full_name" label={tc("fullName")} defaultValue={profile.full_name} autoComplete="name" />
      <F name="phone" label={tc("phone")} type="tel" defaultValue={profile.phone} autoComplete="tel" />
      <div>
        <Label htmlFor={`${id}-type`}>{tc("customerType")}</Label>
        <select id={`${id}-type`} name="customer_type" defaultValue={profile.customer_type ?? "consumer"} className={selectClass()}>
          <option value="consumer">{tc("consumer")}</option>
          <option value="business">{tc("business")}</option>
        </select>
      </div>
      <F name="company_name" label={tc("companyName")} defaultValue={profile.company_name} autoComplete="organization" />
      <div>
        <F name="vat_id" label={tc("vatId")} defaultValue={profile.vat_id} />
        <FieldHint>{t("vatIdNote")}</FieldHint>
      </div>
      <div>
        <Label htmlFor={`${id}-lang`}>{t("preferredLanguage")}</Label>
        <select id={`${id}-lang`} name="preferred_locale" defaultValue={profile.preferred_locale ?? "pl"} className={selectClass()}>
          {routing.locales.map((l) => (
            <option key={l} value={l} lang={l}>
              {LOCALE_ENDONYMS[l]}
            </option>
          ))}
        </select>
      </div>
      <Feedback state={state} />
      <div>
        <Button type="submit" disabled={pending}>
          {t("save")}
        </Button>
      </div>
    </form>
  );
}

export function AddressForm({ countries }: { countries: string[] }) {
  const t = useTranslations("Account");
  const tc = useTranslations("Checkout");
  const locale = useLocale();
  const id = useId();
  const [state, action, pending] = useActionState(addAddressAction, initial);
  const names = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const sorted = useMemo(
    () => [...countries].sort((a, b) => (names.of(a) ?? a).localeCompare(names.of(b) ?? b, locale)),
    [countries, names, locale],
  );
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label htmlFor={`${id}-kind`}>{t("addressKind")}</Label>
        <select id={`${id}-kind`} name="kind" className={selectClass()} defaultValue="shipping">
          <option value="shipping">{t("kindShipping")}</option>
          <option value="billing">{t("kindBilling")}</option>
        </select>
      </div>
      <F name="full_name" label={tc("fullName")} required autoComplete="name" />
      <F name="company_name" label={tc("companyName")} autoComplete="organization" />
      <div className="sm:col-span-2">
        <F name="street" label={tc("street")} required autoComplete="street-address" />
      </div>
      <F name="postal_code" label={tc("postalCode")} required autoComplete="postal-code" />
      <F name="city" label={tc("city")} required autoComplete="address-level2" />
      <div>
        <Label htmlFor={`${id}-country`}>{tc("country")}</Label>
        <select id={`${id}-country`} name="country_code" required className={selectClass()} defaultValue={locale === "pl" ? "PL" : ""}>
          <option value="">{tc("countryPlaceholder")}</option>
          {sorted.map((c) => (
            <option key={c} value={c}>
              {names.of(c) ?? c}
            </option>
          ))}
        </select>
      </div>
      <F name="region" label={tc("region")} autoComplete="address-level1" />
      <F name="phone" label={tc("phone")} type="tel" autoComplete="tel" />
      <div className="sm:col-span-2 space-y-3">
        <Feedback state={state} />
        <Button type="submit" disabled={pending}>
          {t("addAddress")}
        </Button>
      </div>
    </form>
  );
}

export function DeleteAccountForm() {
  const t = useTranslations("Account");
  const locale = useLocale();
  const [state, action, pending] = useActionState(deleteAccountAction, initial);
  return (
    <form action={action} className="max-w-xl space-y-4 rounded border border-danger/60 p-5">
      <input type="hidden" name="locale" value={locale} />
      <p className="text-sm text-bone-300">{t("deleteInfo")}</p>
      <F name="confirmEmail" label={t("deleteConfirm")} type="email" required />
      <Feedback state={state} />
      <Button type="submit" variant="secondary" disabled={pending} className="border-danger text-danger-text">
        {t("deleteButton")}
      </Button>
    </form>
  );
}
