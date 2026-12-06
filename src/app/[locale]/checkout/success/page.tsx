import type { Metadata } from "next";
import { Suspense } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { ClearCartAfterOrder } from "@/components/checkout/clear-cart";
import { Link } from "@/i18n/navigation";
import { loadOrder } from "@/lib/orders/load.server";
import { proformaSignedUrl } from "@/lib/orders/notify.server";
import { loadAllSettings } from "@/lib/orders/settings.server";
import { toMajor } from "@/lib/pricing/money";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("checkoutSuccess"), robots: { index: false, follow: false } };
}

async function SuccessContent({ searchParams }: { searchParams: PageProps<"/[locale]/checkout/success">["searchParams"] }) {
  const t = await getTranslations("CheckoutResult");
  const format = await getFormatter();
  const params = await searchParams;
  const id = typeof params.order === "string" && /^[0-9a-f-]{36}$/i.test(params.order) ? params.order : null;
  const order = id ? await loadOrder({ id }) : null;
  if (!order) return <p className="text-bone-300">{t("notFound")}</p>;

  const money = (minor: number) => format.number(toMajor(minor), { style: "currency", currency: order.currency });
  const date = (iso: string) => format.dateTime(new Date(`${iso}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  const transfer = order.payment_method === "bank_transfer";
  const paid = order.payment_status === "paid";
  const held = order.status === "verification_hold";

  let bankRows: [string, string][] = [];
  let proformaUrl: string | null = null;
  if (transfer) {
    const { private: priv } = await loadAllSettings();
    const acc = priv.bankAccounts[order.currency];
    bankRows = [
      [t("amount"), money(order.total_gross)],
      [t("transferTitle"), order.number],
      ...(acc ? ([[t("bankAccount"), `${acc.holder}, ${acc.iban}${acc.swift ? `, SWIFT ${acc.swift}` : ""}`]] as [string, string][]) : []),
    ];
    if (order.proforma_path) proformaUrl = await proformaSignedUrl(order.proforma_path);
  }

  return (
    <div className="space-y-6">
      <ClearCartAfterOrder orderId={order.id} />
      <div>
        <TechLabel>{t("orderNumber")}</TechLabel>
        <p className="mt-1 font-mono text-2xl font-tabular">{order.number}</p>
      </div>
      <p className="max-w-prose">
        {transfer
          ? t("transferText", { email: order.email, date: order.payment_due_date ? date(order.payment_due_date) : "—" })
          : held
            ? t("holdText")
            : paid
              ? t("paidText", { email: order.email })
              : t("processingText", { email: order.email })}
      </p>
      {transfer ? (
        <dl className="max-w-xl divide-y divide-graphite-700 rounded border border-graphite-700 bg-graphite-800 px-4">
          {bankRows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-bone-300">{k}</dt>
              <dd className="font-mono font-tabular">{v}</dd>
            </div>
          ))}
          {bankRows.length < 3 ? <p className="py-3 text-sm text-bone-300">{t("accountPending")}</p> : null}
        </dl>
      ) : null}
      {proformaUrl ? (
        <Button asChild variant="secondary">
          <a href={proformaUrl}>{t("downloadProforma")}</a>
        </Button>
      ) : null}
      {!transfer && !paid && !held ? (
        <Button asChild variant="secondary">
          <Link href={{ pathname: "/checkout/success", query: { order: order.id } }}>{t("refresh")}</Link>
        </Button>
      ) : null}
      {order.estimated_ship_from && order.estimated_ship_to ? (
        <p className="text-bone-300">
          {t("shipEstimate", { from: date(order.estimated_ship_from), to: date(order.estimated_ship_to) })}
        </p>
      ) : null}
      {!order.user_id ? (
        <div className="rounded border border-graphite-700 p-5">
          <p className="text-bone-300">{t("createAccount")}</p>
          <Link href="/account" className="mt-2 inline-block text-sand-400 underline underline-offset-4">
            {t("createAccountCta")}
          </Link>
        </div>
      ) : null}
      <Button asChild>
        <Link href="/shop">{t("backToShop")}</Link>
      </Button>
    </div>
  );
}

export default async function SuccessPage({ searchParams }: PageProps<"/[locale]/checkout/success">) {
  const t = await getTranslations("CheckoutResult");
  return (
    <Container className="py-12">
      <h1 className="mb-8">{t("successTitle")}</h1>
      <Suspense fallback={<div aria-busy="true" aria-label={t("loading")} className="h-48 rounded border border-graphite-700 bg-graphite-800" />}>
        <SuccessContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
