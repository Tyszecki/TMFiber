"use client";

import { track } from "@/components/analytics/tracker";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { useId, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Turnstile } from "@/components/ui/turnstile";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { submitRfqAction } from "@/lib/rfq/actions";

type Option = { sku: string; name: string };

const selectCls = "h-11 w-full rounded border border-graphite-700 bg-graphite-950 px-3 text-bone-100 focus-visible:border-sand-400";

type RfqFormProps = { products: Option[]; countries: string[]; turnstileSiteKey: string | null; initial?: { sku: string; qty: number } | null };

/** Wholesale form pre-filled from ?product=SKU&qty=N (links from product pages while sales are off). */
export function RfqFormFromQuery(props: Omit<RfqFormProps, "initial">) {
  const params = useSearchParams();
  const sku = params.get("product");
  const qty = Number(params.get("qty"));
  const initial = sku && props.products.some((p) => p.sku === sku) ? { sku, qty: Number.isInteger(qty) && qty > 0 && qty <= 1_000_000 ? qty : 10 } : null;
  return <RfqForm key={initial ? `${initial.sku}-${initial.qty}` : "empty"} {...props} initial={initial} />;
}

export function RfqForm({ products, countries, turnstileSiteKey, initial = null }: RfqFormProps) {
  const t = useTranslations("Wholesale");
  const tc = useTranslations("Checkout");
  const locale = useLocale() as AppLocale;
  const ids = useId();
  const [rows, setRows] = useState([{ key: 0, sku: initial?.sku ?? "", qty: initial?.qty ?? 10 }]);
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
        locale,
        companyName: s("companyName"),
        contactName: s("contactName"),
        email: s("email"),
        phone: s("phone"),
        country: s("country"),
        vatId: s("vatId"),
        items: rows.filter((r) => r.sku).map((r) => ({ sku: r.sku, qty: r.qty })),
        endUser: s("endUser"),
        intendedUse: s("intendedUse"),
        message: s("message"),
        privacy: form.get("privacy") === "on" ? true : (false as unknown as true),
        turnstileToken: s("turnstileToken") || undefined,
      });
      if (res.status === "sent") {
        setStatus("sent");
        track("rfq_submit");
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
        <h2 className="text-xl">{t("sentTitle")}</h2>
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
      {input("companyName", tc("companyName"), { required: true, autoComplete: "organization" })}
      {input("vatId", t("vatId"))}
      {input("contactName", tc("contactPerson"), { required: true, autoComplete: "name" })}
      {input("email", tc("email"), { type: "email", required: true, autoComplete: "email" })}
      {input("phone", tc("phone"), { type: "tel", autoComplete: "tel" })}
      <div>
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

      <fieldset className="sm:col-span-2">
        <legend className="mb-3 font-medium">{t("products")}</legend>
        <ul className="space-y-3">
          {rows.map((row, i) => (
            <li key={row.key} className="grid grid-cols-[1fr_7rem_auto] items-end gap-3">
              <div>
                <Label htmlFor={`${ids}-p${row.key}`} className={i ? "sr-only" : undefined}>
                  {t("product")}
                </Label>
                <select
                  id={`${ids}-p${row.key}`}
                  value={row.sku}
                  onChange={(e) => setRows(rows.map((r) => (r.key === row.key ? { ...r, sku: e.target.value } : r)))}
                  className={selectCls}
                >
                  <option value="">{t("choose")}</option>
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor={`${ids}-q${row.key}`} className={i ? "sr-only" : undefined}>
                  {t("quantity")}
                </Label>
                <Input
                  id={`${ids}-q${row.key}`}
                  type="number"
                  min={1}
                  value={row.qty}
                  onChange={(e) => setRows(rows.map((r) => (r.key === row.key ? { ...r, qty: Math.max(1, Math.floor(Number(e.target.value) || 1)) } : r)))}
                  className="font-mono"
                />
              </div>
              <button
                type="button"
                aria-label={t("removeRow")}
                onClick={() => setRows(rows.length > 1 ? rows.filter((r) => r.key !== row.key) : rows)}
                className="inline-flex size-11 items-center justify-center rounded text-bone-300 hover:bg-graphite-800"
              >
                <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => setRows([...rows, { key: Date.now(), sku: "", qty: 10 }])}>
          <Plus strokeWidth={1.5} aria-hidden /> {t("addRow")}
        </Button>
      </fieldset>

      {input("endUser", t("endUser"))}
      {input("intendedUse", t("intendedUse"))}
      <div className="sm:col-span-2">
        <Label htmlFor={`${ids}-message`}>{t("message")}</Label>
        <textarea id={`${ids}-message`} name="message" rows={5} className="w-full rounded border border-graphite-700 bg-graphite-950 p-3 text-bone-100 focus-visible:border-sand-400" />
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
          {t(`errors.${reason as "invalid"}`)}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}
