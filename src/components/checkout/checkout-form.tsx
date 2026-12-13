"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState, useTransition } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { useBuyerType } from "@/lib/buyer-type";
import { useCart } from "@/lib/cart/cart-store";
import { getQuoteAction, placeOrderAction, verifyVatAction, type VatCheckView } from "@/lib/checkout/actions";
import type { QuoteView } from "@/lib/checkout/quote.server";
import { checkoutSchema, needsViesCheck, type CheckoutInput } from "@/lib/checkout/schema";
import { cn } from "@/lib/utils";
import { useMoney, useShortDate } from "./money";

export const CLEAR_CART_FLAG = "clear-cart-after-order";

type Props = {
  countries: string[];
  buyNow: { productId: string; qty: number } | null;
};

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  const t = useTranslations("Checkout");
  return (
    <section className="border-t border-graphite-700 py-8 first:border-t-0 first:pt-0">
      <p className="tech-label">{t("step", { n })}</p>
      <h2 className="mt-1 mb-5 text-xl">{title}</h2>
      {children}
    </section>
  );
}

export function CheckoutForm({ countries, buyNow }: Props) {
  const t = useTranslations("Checkout");
  const tErr = useTranslations("Checkout.errors");
  const locale = useLocale() as AppLocale;
  const cart = useCart();
  const preferredType = useBuyerType();
  const ids = useId();
  const [quote, setQuote] = useState<QuoteView | null>(null);
  const [vatCheck, setVatCheck] = useState<{ key: string; result: VatCheckView } | null>(null);
  const [checkingVat, startVatCheck] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [redirecting, setRedirecting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const lines = useMemo(() => (buyNow ? [buyNow] : cart.map((l) => ({ ...l }))), [buyNow, cart]);

  const regionNames = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const sortedCountries = useMemo(() => {
    const collator = new Intl.Collator(locale);
    return [...countries].sort((a, b) => collator.compare(regionNames.of(a) ?? a, regionNames.of(b) ?? b));
  }, [countries, locale, regionNames]);

  const form = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    mode: "onTouched",
    defaultValues: {
      locale,
      customerType: preferredType,
      email: "",
      phone: "",
      companyName: "",
      vatId: "",
      billing: { fullName: "", company: "", street: "", postalCode: "", city: "", region: "", country: locale === "pl" ? "PL" : "" },
      shippingSameAsBilling: true,
      paymentMethod: "stripe",
      acceptTerms: false as unknown as true,
      noReexport: false as unknown as true,
      businessPurpose: false,
      lines,
    },
  });
  const { register, control, setValue, setError, formState } = form;
  const errors = formState.errors;

  useEffect(() => setValue("lines", lines), [lines, setValue]);

  const customerType = useWatch({ control, name: "customerType" });
  const billingCountry = useWatch({ control, name: "billing.country" });
  const sameAsBilling = useWatch({ control, name: "shippingSameAsBilling" });
  const shippingCountry = useWatch({ control, name: "shipping.country" });
  const vatId = useWatch({ control, name: "vatId" });
  const paymentMethod = useWatch({ control, name: "paymentMethod" });
  const business = customerType === "business";
  const deliveryCountry = (sameAsBilling ? billingCountry : shippingCountry) || null;
  const viesApplies = business && !!billingCountry && needsViesCheck("business", billingCountry);

  useEffect(() => {
    if (!business) setValue("paymentMethod", "stripe");
  }, [business, setValue]);
  // A VIES result is only valid for the exact number/country it was checked for.
  const vatKey = `${customerType}|${billingCountry}|${vatId}`;
  const vat = vatCheck?.key === vatKey ? vatCheck.result : null;

  // Live quote from the server whenever pricing inputs change.
  useEffect(() => {
    if (!lines.length) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const q = await getQuoteAction({
        locale,
        lines,
        customerType: business ? "business" : "consumer",
        country: deliveryCountry && /^[A-Z]{2}$/.test(deliveryCountry) ? deliveryCountry : null,
        vatIdValid: vat?.status === "valid" ? true : vat?.status === "invalid" ? false : null,
      });
      if (!cancelled) setQuote(q);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [lines, locale, business, deliveryCountry, vat]);

  const money = useMoney(quote?.currency ?? (locale === "pl" ? "PLN" : "EUR"));
  const shortDate = useShortDate();

  function checkVat() {
    if (!vatId || !billingCountry) return;
    const key = vatKey;
    startVatCheck(async () => setVatCheck({ key, result: await verifyVatAction({ country: billingCountry, vatId }) }));
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startSubmit(async () => {
      const result = await placeOrderAction({ ...values, lines });
      if (result.ok) {
        setRedirecting(true);
        try {
          if (!buyNow) window.sessionStorage.setItem(CLEAR_CART_FLAG, result.orderId);
        } catch {
          // ignore storage errors
        }
        window.location.assign(result.redirectUrl);
        return;
      }
      if ("fieldErrors" in result && result.fieldErrors) {
        for (const [path, message] of Object.entries(result.fieldErrors)) {
          setError(path as FieldPath<CheckoutInput>, { message });
        }
      }
      setFormError(result.error === "validation" ? tErr("form") : tErr(result.error));
    });
  }, () => setFormError(tErr("form")));

  const err = (path: string) => {
    const e = path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], errors) as
      | { message?: string }
      | undefined;
    return e?.message ? tErr(e.message as "required") : null;
  };

  function field({
    name,
    label,
    type = "text",
    autoComplete,
    hint,
  }: {
    name: FieldPath<CheckoutInput>;
    label: string;
    type?: string;
    autoComplete?: string;
    hint?: string;
  }) {
    const id = `${ids}-${name}`;
    const message = err(name);
    return (
      <div>
        <Label htmlFor={id}>{label}</Label>
        <Input
          id={id}
          type={type}
          autoComplete={autoComplete}
          aria-invalid={message ? true : undefined}
          aria-describedby={[hint ? `${id}-hint` : null, message ? `${id}-err` : null].filter(Boolean).join(" ") || undefined}
          {...register(name)}
        />
        {hint ? <FieldHint id={`${id}-hint`}>{hint}</FieldHint> : null}
        {message ? <FieldError id={`${id}-err`}>{message}</FieldError> : null}
      </div>
    );
  }

  function countrySelect({ name }: { name: "billing.country" | "shipping.country" | "endUser.country" }) {
    const id = `${ids}-${name}`;
    const message = err(name);
    return (
      <div>
        <Label htmlFor={id}>{name === "endUser.country" ? t("endUserCountry") : t("country")}</Label>
        <select
          id={id}
          autoComplete={name === "endUser.country" ? undefined : "country"}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-err` : undefined}
          className="h-11 w-full rounded border border-graphite-700 bg-graphite-950 px-3 text-bone-100 focus-visible:border-sand-400 aria-invalid:border-danger"
          {...register(name)}
        >
          <option value="">{t("countryPlaceholder")}</option>
          {sortedCountries.map((c) => (
            <option key={c} value={c}>
              {regionNames.of(c) ?? c}
            </option>
          ))}
        </select>
        {message ? <FieldError id={`${id}-err`}>{message}</FieldError> : null}
      </div>
    );
  }

  function address({ prefix }: { prefix: "billing" | "shipping" }) {
    const country = prefix === "billing" ? billingCountry : shippingCountry;
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          {field({ name: `${prefix}.fullName`, label: business ? t("contactPerson") : t("fullName"), autoComplete: "name" })}
        </div>
        {prefix === "shipping" && business ? (
          <div className="sm:col-span-2">
            {field({ name: "shipping.company", label: t("companyName"), autoComplete: "organization" })}
          </div>
        ) : null}
        <div className="sm:col-span-2">
          {field({ name: `${prefix}.street`, label: t("street"), autoComplete: "street-address" })}
        </div>
        {field({ name: `${prefix}.postalCode`, label: t("postalCode"), autoComplete: "postal-code" })}
        {field({ name: `${prefix}.city`, label: t("city"), autoComplete: "address-level2" })}
        {countrySelect({ name: `${prefix}.country` })}
        {field({ name: `${prefix}.region`, label: country === "UA" ? t("regionUa") : t("region"), autoComplete: "address-level1" })}
      </div>
    );
  }

  const choice = (active: boolean) =>
    cn(
      "flex cursor-pointer items-start gap-3 rounded border p-4 transition-colors duration-150",
      active ? "border-sand-400 bg-graphite-800" : "border-graphite-700 hover:border-signal-500",
    );

  if (!lines.length) {
    return (
      <div className="rounded border border-graphite-700 bg-graphite-800 p-8">
        <p className="text-bone-300">{t("emptyCart")}</p>
        <Link href="/shop" className="mt-4 inline-block text-sand-400 underline underline-offset-4">
          {t("editCart")}
        </Link>
      </div>
    );
  }

  const vatLabel =
    quote?.vat.scheme === "eu_reverse_charge"
      ? t("vatReverse")
      : quote?.vat.scheme === "export_zero"
        ? t("vatExport")
        : t("vat", { rate: quote?.vat.rate ?? 0 });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div>
        <Section n={1} title={t("customerType")}>
          <fieldset>
            <legend className="sr-only">{t("customerType")}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["consumer", "business"] as const).map((type) => (
                <label key={type} className={choice(customerType === type)}>
                  <input type="radio" value={type} className="mt-1 accent-sand-400" {...register("customerType")} />
                  <span>{t(type)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </Section>

        <Section n={2} title={t("contact")}>
          <div className="grid gap-4 sm:grid-cols-2">
            {field({ name: "email", label: t("email"), type: "email", autoComplete: "email" })}
            {field({ name: "phone", label: t("phone"), type: "tel", autoComplete: "tel" })}
          </div>
        </Section>

        <Section n={3} title={t("billing")}>
          {business ? (
            <div className="mb-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                {field({ name: "companyName", label: t("companyName"), autoComplete: "organization" })}
              </div>
              <div className="sm:col-span-2">
                {field({ name: "vatId", label: t("vatId"), hint: viesApplies ? t("vatIdHint") : undefined })}
                {viesApplies ? (
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <Button type="button" variant="secondary" size="sm" onClick={checkVat} disabled={!vatId || checkingVat}>
                      {checkingVat ? t("vatChecking") : t("vatCheck")}
                    </Button>
                    <p role="status" aria-live="polite" className="text-sm">
                      {vat?.status === "valid" ? (
                        <span className="text-success-text">{vat.name ? t("vatValidName", { name: vat.name }) : t("vatValid")}</span>
                      ) : vat?.status === "invalid" ? (
                        <span className="text-warning-text">{t("vatInvalid")}</span>
                      ) : vat?.status === "unavailable" ? (
                        <span className="text-warning-text">{t("vatUnavailable")}</span>
                      ) : null}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {address({ prefix: "billing" })}
        </Section>

        <Section n={4} title={t("shippingAddress")}>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="size-4 accent-sand-400" {...register("shippingSameAsBilling")} />
            <span>{t("sameAsBilling")}</span>
          </label>
          {!sameAsBilling ? (
            <div className="mt-5">
              {address({ prefix: "shipping" })}
            </div>
          ) : null}
        </Section>

        <Section n={5} title={t("delivery")}>
          <div className="rounded border border-graphite-700 p-4">
            <p>{t("deliveryCourier")}</p>
            <p className="mt-1 text-sm text-bone-300">
              {!quote || quote.shippingStatus === "unknown"
                ? t("deliveryUnknown")
                : quote.shippingStatus === "free"
                  ? t("deliveryFree")
                  : quote.shippingStatus === "ok"
                    ? money(quote.shippingNet + quote.shippingVat)
                    : quote.shippingStatus === "too_heavy"
                      ? t("deliveryTooHeavy")
                      : t("deliveryNotConfigured")}
            </p>
          </div>
        </Section>

        <Section n={6} title={t("payment")}>
          <fieldset>
            <legend className="sr-only">{t("payment")}</legend>
            <div className="grid gap-3">
              <label className={choice(paymentMethod === "stripe")}>
                <input type="radio" value="stripe" className="mt-1 accent-sand-400" {...register("paymentMethod")} />
                <span>
                  <span className="block">{t("paymentStripe")}</span>
                  <span className="block text-sm text-bone-300">{t("paymentStripeHint")}</span>
                </span>
              </label>
              {business ? (
                <label className={choice(paymentMethod === "bank_transfer")}>
                  <input type="radio" value="bank_transfer" className="mt-1 accent-sand-400" {...register("paymentMethod")} />
                  <span>
                    <span className="block">{t("paymentTransfer")}</span>
                    <span className="block text-sm text-bone-300">{t("paymentTransferHint")}</span>
                  </span>
                </label>
              ) : null}
            </div>
            {err("paymentMethod") ? <FieldError>{err("paymentMethod")}</FieldError> : null}
          </fieldset>
        </Section>

        <Section n={7} title={t("consents")}>
          <div className="space-y-4">
            {(
              [
                [
                  "acceptTerms",
                  t.rich("acceptTerms", {
                    terms: (chunks) => (
                      <Link href="/terms" target="_blank" className="text-sand-400 underline underline-offset-4">
                        {chunks}
                      </Link>
                    ),
                    privacy: (chunks) => (
                      <Link href="/privacy" target="_blank" className="text-sand-400 underline underline-offset-4">
                        {chunks}
                      </Link>
                    ),
                  }),
                ],
                ["noReexport", t("noReexport")],
                ...(business ? [["businessPurpose", t("businessPurpose")] as const] : []),
              ] as [FieldPath<CheckoutInput>, React.ReactNode][]
            ).map(([name, label]) => {
              const message = err(name);
              return (
                <div key={name}>
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 accent-sand-400"
                      aria-invalid={message ? true : undefined}
                      aria-describedby={message ? `${ids}-${name}-err` : undefined}
                      {...register(name)}
                    />
                    <span className="text-sm">{label}</span>
                  </label>
                  {message ? <FieldError id={`${ids}-${name}-err`}>{message}</FieldError> : null}
                </div>
              );
            })}

            {business && quote?.endUserRequired ? (
              <fieldset className="mt-6 rounded border border-signal-600 p-4">
                <legend className="px-2 font-medium">{t("endUser")}</legend>
                <p className="mb-4 text-sm text-bone-300">{t("endUserIntro")}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    {field({ name: "endUser.name", label: t("endUserName") })}
                  </div>
                  {countrySelect({ name: "endUser.country" })}
                  {field({ name: "endUser.intendedUse", label: t("endUserUse") })}
                </div>
              </fieldset>
            ) : null}
          </div>
        </Section>
      </div>

      <aside className="h-fit space-y-4 rounded border border-graphite-700 bg-graphite-800 p-5 lg:sticky lg:top-24">
        <p className="tech-label">{t("step", { n: 8 })}</p>
        <h2 className="text-xl">{t("summary")}</h2>
        {quote ? (
          <>
            <ul className="divide-y divide-graphite-700 text-sm">
              {quote.lines.map((l) => (
                <li key={l.productId} className="flex justify-between gap-3 py-2">
                  <span>
                    {l.name} <span className="font-mono text-bone-300">× {l.qty}</span>
                  </span>
                  <span className="font-mono font-tabular">{money(l.lineNet)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-graphite-700 pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-bone-300">{t("subtotal")}</dt>
                <dd className="font-mono font-tabular">{money(quote.subtotalNet)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-bone-300">{t("shippingNet")}</dt>
                <dd className="font-mono font-tabular">{quote.shippingStatus === "unknown" ? "—" : money(quote.shippingNet)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-bone-300">{vatLabel}</dt>
                <dd className="font-mono font-tabular">{money(quote.vatTotal)}</dd>
              </div>
              <div className="flex justify-between border-t border-graphite-700 pt-2 text-base">
                <dt className="font-medium">{t("total")}</dt>
                <dd className="font-mono text-xl font-tabular">{money(quote.totalGross)}</dd>
              </div>
            </dl>
            {quote.shipWindow ? (
              <p className="text-sm text-bone-300">
                {t("shipEstimate", { from: shortDate(quote.shipWindow.from), to: shortDate(quote.shipWindow.to) })}
              </p>
            ) : null}
          </>
        ) : (
          <div aria-busy="true" className="h-40 rounded bg-graphite-900" />
        )}

        {formError ? (
          <p role="alert" className="rounded border border-danger p-3 text-sm text-danger-text">
            {formError}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={submitting || redirecting || !quote}>
          {redirecting ? t("redirecting") : submitting ? t("submitting") : t("submit")}
        </Button>
        <Link href="/cart" className="block text-center text-sm text-sand-400 underline underline-offset-4">
          {t("editCart")}
        </Link>
      </aside>
    </form>
  );
}
