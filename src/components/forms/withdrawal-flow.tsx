"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Turnstile } from "@/components/ui/turnstile";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { lookupWithdrawalOrder, submitWithdrawal, type LookupResult } from "@/lib/withdrawal/actions";

type Found = Extract<LookupResult, { status: "found" }>;

export function WithdrawalFlow({ initialNumber, turnstileSiteKey }: { initialNumber: string; turnstileSiteKey: string | null }) {
  const t = useTranslations("Withdrawal");
  const format = useFormatter();
  const locale = useLocale() as AppLocale;
  const ids = useId();
  const [number, setNumber] = useState(initialNumber);
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<Found | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [step, setStep] = useState<"lookup" | "select" | "confirm" | "done">("lookup");
  const [message, setMessage] = useState<string | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const selected = order ? order.items.filter((i) => (qty[i.id] ?? 0) > 0) : [];
  const day = (iso: string) => format.dateTime(new Date(`${iso}T12:00:00Z`), { dateStyle: "long", timeZone: "UTC" });

  function lookup(form: FormData) {
    setMessage(null);
    start(async () => {
      const res = await lookupWithdrawalOrder({
        locale,
        number,
        email,
        turnstileToken: (form.get("turnstileToken") as string) || undefined,
      });
      if (res.status === "found") {
        setOrder(res);
        setQty(Object.fromEntries(res.items.map((i) => [i.id, i.available])));
        setStep("select");
      } else if (res.status === "expired") {
        setMessage(t("expired", { date: day(res.deadline!) }));
      } else {
        setMessage(t(`errors.${res.status}`));
      }
    });
  }

  function confirm() {
    if (!order) return;
    setMessage(null);
    start(async () => {
      const res = await submitWithdrawal({
        locale,
        number,
        email,
        items: selected.map((i) => ({ id: i.id, qty: qty[i.id] })),
        confirm: true,
      });
      if (res.status === "submitted") {
        setSubmittedAt(res.submittedAt);
        setStep("done");
      } else {
        setMessage(t(res.reason === "expired" ? "errors.expired" : res.reason === "closed" ? "errors.closed" : "errors.submit"));
      }
    });
  }

  if (step === "done" && submittedAt) {
    return (
      <div role="status" className="rounded border border-success p-6">
        <h2 className="text-xl">{t("doneTitle")}</h2>
        <p className="mt-3">{t("doneText", { date: format.dateTime(new Date(submittedAt), { dateStyle: "long", timeStyle: "medium" }) })}</p>
        <p className="mt-2 text-bone-300">{t("doneEmail", { email })}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ol className="flex flex-wrap gap-3 text-sm" aria-label={t("stepsLabel")}>
        {(["lookup", "select", "confirm"] as const).map((s, i) => (
          <li key={s} aria-current={step === s ? "step" : undefined} className={step === s ? "text-sand-300" : "text-bone-300"}>
            {i + 1}. {t(`step.${s}`)}
          </li>
        ))}
      </ol>

      {step === "lookup" ? (
        <form action={lookup} className="grid max-w-md gap-4">
          <div>
            <Label htmlFor={`${ids}-n`}>{t("orderNumber")}</Label>
            <Input id={`${ids}-n`} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="ZS-2026-000123" required />
          </div>
          <div>
            <Label htmlFor={`${ids}-e`}>{t("email")}</Label>
            <Input id={`${ids}-e`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <Turnstile siteKey={turnstileSiteKey} />
          <Button type="submit" disabled={pending}>
            {t("find")}
          </Button>
        </form>
      ) : null}

      {step === "select" && order ? (
        <div className="space-y-4">
          <p>
            {t("orderInfo", { number: order.number, date: format.dateTime(new Date(order.orderDate), { dateStyle: "long" }) })}
            {order.deadline ? ` ${t("deadline", { date: day(order.deadline) })}` : ` ${t("beforeDelivery")}`}
          </p>
          <fieldset>
            <legend className="mb-3 font-medium">{t("selectItems")}</legend>
            <ul className="divide-y divide-graphite-700 border-y border-graphite-700">
              {order.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                  <label htmlFor={`${ids}-${item.id}`} className={item.available ? "" : "text-bone-300"}>
                    {item.name} <span className="tech-label">({item.sku})</span>
                    {!item.available ? <span className="ml-2 text-sm">{t("alreadyWithdrawn")}</span> : null}
                  </label>
                  <span className="flex items-center gap-2">
                    <Input
                      id={`${ids}-${item.id}`}
                      type="number"
                      min={0}
                      max={item.available}
                      disabled={!item.available}
                      value={qty[item.id] ?? 0}
                      onChange={(e) => setQty({ ...qty, [item.id]: Math.min(item.available, Math.max(0, Math.floor(Number(e.target.value) || 0))) })}
                      className="w-24 text-center font-mono"
                    />
                    <span className="text-sm text-bone-300">/ {item.available}</span>
                  </span>
                </li>
              ))}
            </ul>
          </fieldset>
          {!selected.length ? <FieldError>{t("selectAtLeastOne")}</FieldError> : null}
          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={() => setStep("lookup")}>
              {t("back")}
            </Button>
            <Button type="button" disabled={!selected.length} onClick={() => setStep("confirm")}>
              {t("next")}
            </Button>
          </div>
        </div>
      ) : null}

      {step === "confirm" && order ? (
        <div className="space-y-4">
          <div className="rounded border border-graphite-700 bg-graphite-800 p-5">
            <p className="tech-label">{t("statementTitle")}</p>
            <p className="mt-2">{t("statementIntro", { number: order.number })}</p>
            <ul className="mt-3 list-disc pl-5">
              {selected.map((i) => (
                <li key={i.id}>
                  {i.name} ({i.sku}) × {qty[i.id]}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={() => setStep("select")}>
              {t("back")}
            </Button>
            <Button type="button" onClick={confirm} disabled={pending}>
              {t("confirm")}
            </Button>
          </div>
        </div>
      ) : null}

      {message ? (
        <div role="alert" className="rounded border border-warning/60 p-4 text-sm">
          <p>{message}</p>
          <Link href="/contact" className="mt-2 inline-block text-sand-400 underline underline-offset-4">
            {t("contactUs")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
