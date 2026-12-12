"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Turnstile } from "@/components/ui/turnstile";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { submitRfqAction } from "@/lib/rfq/actions";

const selectCls = "h-11 w-full rounded border border-graphite-700 bg-graphite-950 px-3 text-bone-100 focus-visible:border-sand-400";

/** Short message form on the contact page; stored with the enquiries in the admin panel. */
export function ContactForm({ countries, turnstileSiteKey }: { countries: string[]; turnstileSiteKey: string | null }) {
  const t = useTranslations("Contact");
  const tw = useTranslations("Wholesale");
  const tc = useTranslations("Checkout");
  const locale = useLocale() as AppLocale;
  const ids = useId();
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");
  const [reason, setReason] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const names = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const sorted = useMemo(() => [...countries].sort((a, b) => (names.of(a) ?? a).localeCompare(names.of(b) ?? b, locale)), [countries, names, locale]);

  function submit(form: FormData) {
    const s = (k: string) => String(form.get(k) ?? "");
    start(async () => {
      const res = await submitRfqAction({
        kind: "contact",
        locale,
        companyName: s("companyName"),
        contactName: s("contactName"),
        email: s("email"),
        phone: s("phone"),
        country: s("country"),
        message: s("message"),
        privacy: form.get("privacy") === "on" ? true : (false as unknown as true),
        turnstileToken: s("turnstileToken") || undefined,
      });
      if (res.status === "sent") {
        setStatus("sent");
      } else {
        setStatus("error");
        setReason(res.reason);
        setErrors(res.fields ?? []);
      }
    });
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded border border-success p-6">
        <h3 className="text-xl">{t("sentTitle")}</h3>
        <p className="mt-3 text-bone-300">{t("sentText")}</p>
      </div>
    );
  }

  const fieldErr = (name: string) => (errors.includes(name) ? <FieldError>{tc("errors.required")}</FieldError> : null);
  const input = (name: string, label: string, opts: { type?: string; required?: boolean; autoComplete?: string } = {}) => (
    <div>
      <Label htmlFor={`${ids}-${name}`}>{label}</Label>
      <Input id={`${ids}-${name}`} name={name} type={opts.type ?? "text"} required={opts.required} autoComplete={opts.autoComplete} aria-invalid={errors.includes(name) || undefined} />
      {fieldErr(name)}
    </div>
  );

  return (
    <form action={submit} className="grid gap-5 sm:grid-cols-2">
      {input("contactName", t("name"), { required: true, autoComplete: "name" })}
      {input("companyName", t("company"), { autoComplete: "organization" })}
      {input("email", tc("email"), { type: "email", required: true, autoComplete: "email" })}
      {input("phone", tc("phone"), { type: "tel", autoComplete: "tel" })}
      <div className="sm:col-span-2">
        <Label htmlFor={`${ids}-country`}>{tc("country")}</Label>
        <select id={`${ids}-country`} name="country" required className={selectCls} defaultValue={locale === "pl" ? "PL" : ""}>
          <option value="">{tc("countryPlaceholder")}</option>
          {sorted.map((c) => (
            <option key={c} value={c}>
              {names.of(c) ?? c}
            </option>
          ))}
        </select>
        {fieldErr("country")}
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor={`${ids}-message`}>{tw("message")}</Label>
        <textarea
          id={`${ids}-message`}
          name="message"
          rows={5}
          required
          aria-invalid={errors.includes("message") || undefined}
          className="w-full rounded border border-graphite-700 bg-graphite-950 p-3 text-bone-100 focus-visible:border-sand-400"
        />
        {fieldErr("message")}
      </div>
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="privacy" required className="mt-1 size-4 accent-sand-400" />
        <span>
          {t.rich("privacy", {
            privacy: (c) => (
              <Link href="/privacy" target="_blank" className="text-sand-400 underline underline-offset-4">
                {c}
              </Link>
            ),
          })}
        </span>
      </label>
      <div className="sm:col-span-2">
        <Turnstile siteKey={turnstileSiteKey} />
      </div>
      {status === "error" ? (
        <p role="alert" className="rounded border border-danger p-3 text-sm text-danger-text sm:col-span-2">
          {tw(`errors.${reason as "invalid"}`)}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending} data-track="contact_form">
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}
