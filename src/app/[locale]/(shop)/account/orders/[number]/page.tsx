import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AccountShell, AccountSkeleton, requireUser } from "@/components/account/account-shell";
import { OrderStatusBadge } from "@/components/account/status-badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getMyOrder, proformaLink } from "@/lib/account/queries.server";
import { toMajor } from "@/lib/pricing/money";
import { withdrawalEligibility } from "@/lib/withdrawal/eligibility";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("orderTitle"), robots: { index: false } };
}

async function OrderContent({ params }: { params: PageProps<"/[locale]/account/orders/[number]">["params"] }) {
  const user = await requireUser();
  const { number } = await params;
  const order = await getMyOrder(decodeURIComponent(number));
  if (!order) notFound();
  const [t, tStatus, tCheckout, format] = await Promise.all([
    getTranslations("Account"),
    getTranslations("OrderStatus"),
    getTranslations("Checkout"),
    getFormatter(),
  ]);
  const money = (v: number) => format.number(toMajor(v), { style: "currency", currency: order.currency });
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });
  const day = (iso: string) => format.dateTime(new Date(`${iso.slice(0, 10)}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  const ship = order.shipping_address as Record<string, string>;
  const history = [...order.order_status_history].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const proforma = order.payment_method === "bank_transfer" ? await proformaLink(order.proforma_path) : null;
  const canWithdraw = withdrawalEligibility(order, new Date()).kind === "eligible";

  return (
    <AccountShell user={user} active={null} title={`${t("orderTitle")} ${order.number}`}>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <OrderStatusBadge status={order.status} />
        <span className="text-sm text-bone-300">{date(order.created_at)}</span>
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        <section aria-labelledby="timeline" className="rounded border border-graphite-700 bg-graphite-800 p-5">
          <h2 id="timeline" className="mb-4 text-lg">{t("timeline")}</h2>
          <ol className="space-y-3 border-l border-graphite-700 pl-4">
            {history.map((h) => (
              <li key={h.id} className="relative">
                <span aria-hidden className="absolute top-2 -left-[21px] size-2.5 rounded-full bg-sand-400" />
                <p>{tStatus(h.to_status)}</p>
                <p className="text-sm text-bone-300">{date(h.created_at)}</p>
              </li>
            ))}
          </ol>
          {order.estimated_ship_from && order.estimated_ship_to ? (
            <p className="mt-4 text-sm text-bone-300">
              {tCheckout("shipEstimate", { from: day(order.estimated_ship_from), to: day(order.estimated_ship_to) })}
            </p>
          ) : null}
        </section>

        <section aria-labelledby="shipment" className="rounded border border-graphite-700 bg-graphite-800 p-5">
          <h2 id="shipment" className="mb-4 text-lg">{t("shipment")}</h2>
          <address className="not-italic text-bone-300">
            {ship.fullName}
            <br />
            {ship.company ? (
              <>
                {ship.company}
                <br />
              </>
            ) : null}
            {ship.street}, {ship.postalCode} {ship.city}, {ship.country}
          </address>
          {order.tracking_number ? (
            <p className="mt-4">
              {t("tracking")}: <span className="font-mono">{order.carrier} {order.tracking_number}</span>
              {order.tracking_url ? (
                <a href={order.tracking_url} target="_blank" rel="noopener noreferrer" className="ml-2 text-sand-400 underline underline-offset-4">
                  {t("trackParcel")}
                </a>
              ) : null}
            </p>
          ) : (
            <p className="mt-4 text-sm text-bone-300">{t("noTracking")}</p>
          )}
        </section>
      </div>

      <section aria-labelledby="items" className="mt-8">
        <h2 id="items" className="mb-4 text-lg">{t("items")}</h2>
        <ul className="divide-y divide-graphite-700 border-y border-graphite-700">
          {order.order_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3">
              <span>
                {i.name_snapshot} <span className="font-mono text-bone-300">× {i.qty}</span>
              </span>
              <span className="font-mono font-tabular">{money(i.line_gross)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-4 py-3 text-bone-300">
            <span>{tCheckout("shippingNet")}</span>
            <span className="font-mono font-tabular">{money(order.shipping_net)}</span>
          </li>
          <li className="flex justify-between gap-4 py-3 text-lg">
            <span>{tCheckout("total")}</span>
            <span className="font-mono font-tabular">{money(order.total_gross)}</span>
          </li>
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        {order.invoice_url ? (
          <Button asChild variant="secondary">
            <a href={order.invoice_url} target="_blank" rel="noopener noreferrer">{t("downloadInvoice")}</a>
          </Button>
        ) : null}
        {proforma ? (
          <Button asChild variant="secondary">
            <a href={proforma}>{t("downloadProforma")}</a>
          </Button>
        ) : null}
        {canWithdraw ? (
          <Button asChild variant="secondary">
            <Link href={{ pathname: "/withdrawal", query: { order: order.number } }}>{t("withdraw")}</Link>
          </Button>
        ) : null}
      </div>
      {order.withdrawals.length ? (
        <p className="mt-4 text-sm text-bone-300">{t("withdrawalSubmitted", { date: date(order.withdrawals[0].submitted_at) })}</p>
      ) : null}
    </AccountShell>
  );
}

export default function OrderPage({ params }: PageProps<"/[locale]/account/orders/[number]">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <OrderContent params={params} />
    </Suspense>
  );
}

// Cache Components needs at least one static param; real orders render on demand.
export function generateStaticParams() {
  return [{ number: "__placeholder__" }];
}
