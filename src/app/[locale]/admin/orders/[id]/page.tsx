import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ActionForm, inputCls, textareaCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { OrderStatusBadge } from "@/components/account/status-badge";
import { Link } from "@/i18n/navigation";
import {
  changeOrderStatusAction,
  markTransferPaidAction,
  markTransferRefundedAction,
  refundOrderAction,
  retryInvoiceAction,
  saveAdminNotesAction,
  updateShipmentAction,
} from "@/lib/admin/actions/orders";
import { adminT } from "@/lib/admin/i18n";
import { proformaSignedUrl } from "@/lib/orders/notify.server";
import { toMajor } from "@/lib/pricing/money";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";

type Addr = Record<string, string>;

function Address({ a }: { a: Addr }) {
  return (
    <address className="not-italic text-sm">
      {a.fullName}
      {a.company ? <>, {a.company}</> : null}
      <br />
      {a.street}, {a.postalCode} {a.city}
      {a.region ? `, ${a.region}` : ""}, {a.country}
    </address>
  );
}

export default async function AdminOrder({ params }: PageProps<"/[locale]/admin/orders/[id]">) {
  await connection(); // admin data is read at request time only (never during the build)
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = createAdminClient();
  const { data: order } = await supabase
    .from("orders")
    .select("*, order_items(*), order_status_history(*), withdrawals(id, status, submitted_at, items)")
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();
  const [t, tStatus, format] = await Promise.all([adminT(), getTranslations("OrderStatus"), getFormatter()]);
  const money = (v: number) => format.number(toMajor(v), { style: "currency", currency: order.currency });
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });
  const proforma = order.proforma_path ? await proformaSignedUrl(order.proforma_path) : null;
  const flags = (Array.isArray(order.flags) ? order.flags : []) as { code: string; detail?: string }[];
  const history = [...order.order_status_history].sort((a, b) => a.id - b.id);
  const endUser = order.end_user_statement as { name?: string; country?: string; intendedUse?: string } | null;
  const consents = order.consents as Record<string, { at?: string; version?: string }>;

  return (
    <>
      <AdminPageTitle title={`${t("order.title")} ${order.number}`}>
        <OrderStatusBadge status={order.status} />
      </AdminPageTitle>

      {flags.length ? (
        <div role="note" className="mb-6 rounded border border-warning/60 p-4 text-sm">
          <p className="mb-2 font-medium text-warning-text">{t("order.flags")}</p>
          <ul className="list-disc pl-5">
            {flags.map((f) => (
              <li key={f.code}>{t(`flags.${f.code as "vat_id_invalid"}`)}{f.detail ? ` (${f.detail})` : ""}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title={t("order.customer")}>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-bone-300">{t("order.email")}</dt><dd><a href={`mailto:${order.email}`} className="underline underline-offset-4">{order.email}</a></dd></div>
            <div><dt className="text-bone-300">{t("order.phone")}</dt><dd>{order.phone ?? "—"}</dd></div>
            <div><dt className="text-bone-300">{t("orders.customerType")}</dt><dd>{order.customer_type === "business" ? t("common.business") : t("common.consumer")}</dd></div>
            {order.company_name ? <div><dt className="text-bone-300">{t("order.company")}</dt><dd>{order.company_name}</dd></div> : null}
            {order.vat_id ? (
              <div>
                <dt className="text-bone-300">{t("order.vatId")}</dt>
                <dd className="font-mono">
                  {order.vat_id} – {order.vat_id_valid === true ? t("order.viesValid") : order.vat_id_valid === false ? t("order.viesInvalid") : t("order.viesUnknown")}
                  {order.vies_request_id ? <span className="block text-xs text-bone-300">VIES: {order.vies_request_id}</span> : null}
                </dd>
              </div>
            ) : null}
            <div><dt className="text-bone-300">{t("order.locale")}</dt><dd className="uppercase">{order.locale}</dd></div>
          </dl>
        </Card>
        <Card title={t("order.addresses")}>
          <p className="tech-label mb-1">{t("order.billing")}</p>
          <Address a={order.billing_address as Addr} />
          <p className="tech-label mt-4 mb-1">{t("order.shipping")}</p>
          <Address a={order.shipping_address as Addr} />
        </Card>
        <Card title={t("order.payment")}>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-bone-300">{t("order.method")}</dt><dd>{t(`method.${order.payment_method}`)} · {t(`payment.${order.payment_status}`)}</dd></div>
            <div><dt className="text-bone-300">{t("order.vatScheme")}</dt><dd>{t(`vatScheme.${order.vat_scheme}`)}</dd></div>
            <div><dt className="text-bone-300">{t("order.total")}</dt><dd className="font-mono">{money(order.total_gross)}{order.amount_refunded ? ` (${t("order.refunded")} ${money(order.amount_refunded)})` : ""}</dd></div>
            {order.paid_at ? <div><dt className="text-bone-300">{t("order.paidAt")}</dt><dd>{date(order.paid_at)}</dd></div> : null}
            <div><dt className="text-bone-300">{t("order.invoice")}</dt><dd>{order.invoice_number ? (order.invoice_url ? <a href={order.invoice_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{order.invoice_number}</a> : order.invoice_number) : "—"}</dd></div>
            {order.invoice_error ? <div><dt className="text-danger-text">{t("order.invoiceError")}</dt><dd className="text-xs">{order.invoice_error}</dd></div> : null}
            {proforma ? <div><dd><a href={proforma} className="underline underline-offset-4">{t("order.downloadProforma")}</a></dd></div> : null}
          </dl>
        </Card>
      </div>

      <Card title={t("order.items")} className="mt-6">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-bone-300"><th className="py-1 font-normal">SKU</th><th className="py-1 font-normal">{t("common.product")}</th><th className="py-1 text-right font-normal">{t("common.qty")}</th><th className="py-1 text-right font-normal">{t("order.unitNet")}</th><th className="py-1 text-right font-normal">VAT</th><th className="py-1 text-right font-normal">{t("order.gross")}</th></tr></thead>
          <tbody>
            {order.order_items.map((i) => (
              <tr key={i.id} className="border-t border-graphite-700">
                <td className="py-1 font-mono">{i.sku}</td><td className="py-1">{i.name_snapshot}</td><td className="py-1 text-right font-mono">{i.qty}</td>
                <td className="py-1 text-right font-mono">{money(i.unit_net)}</td><td className="py-1 text-right font-mono">{Number(i.vat_rate)}%</td><td className="py-1 text-right font-mono">{money(i.line_gross)}</td>
              </tr>
            ))}
            <tr className="border-t border-graphite-700 text-bone-300"><td colSpan={5} className="py-1">{t("order.shippingNet")}</td><td className="py-1 text-right font-mono">{money(order.shipping_net)}</td></tr>
            <tr className="border-t border-graphite-700"><td colSpan={5} className="py-1">{t("order.total")}</td><td className="py-1 text-right font-mono">{money(order.total_gross)}</td></tr>
          </tbody>
        </table>
        {order.estimated_ship_from ? <p className="mt-3 text-sm text-bone-300">{t("order.shipWindow", { from: order.estimated_ship_from, to: order.estimated_ship_to ?? "" })}</p> : null}
        {endUser?.name ? <p className="mt-3 text-sm">{t("order.endUser")}: {endUser.name}, {endUser.country}, {endUser.intendedUse}</p> : null}
        <p className="mt-3 text-xs text-bone-300">
          {t("order.consents")}: {Object.entries(consents ?? {}).map(([k, v]) => `${k} (${v.at ? date(v.at) : ""}${v.version ? `, v${v.version}` : ""})`).join("; ")}
        </p>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title={t("order.changeStatus")}>
          <ActionForm action={changeOrderStatusAction} hidden={{ id: order.id }} submitLabel={t("order.saveStatus")} variant="primary">
            <select name="status" defaultValue={order.status} className={inputCls}>
              {Constants.public.Enums.order_status.map((s) => <option key={s} value={s}>{tStatus(s)}</option>)}
            </select>
            <input name="note" placeholder={t("order.note")} className={inputCls} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="notify" defaultChecked className="accent-sand-400" /> {t("order.notify")}</label>
          </ActionForm>
          <h3 className="mt-6 mb-2 text-base">{t("order.history")}</h3>
          <ol className="space-y-1 text-sm">
            {history.map((h) => (
              <li key={h.id}>
                <span className="text-bone-300">{date(h.created_at)}</span> – {tStatus(h.to_status)}
                {h.customer_notified ? ` ✉` : ""}{h.note ? <span className="text-bone-300"> ({h.note})</span> : null}
              </li>
            ))}
          </ol>
        </Card>

        <Card title={t("order.shipment")}>
          <ActionForm action={updateShipmentAction} hidden={{ id: order.id }} submitLabel={t("common.save")}>
            <input name="carrier" defaultValue={order.carrier ?? ""} placeholder={t("order.carrier")} className={inputCls} />
            <input name="tracking_number" defaultValue={order.tracking_number ?? ""} placeholder={t("order.trackingNumber")} className={inputCls} />
            <input name="tracking_url" defaultValue={order.tracking_url ?? ""} placeholder={t("order.trackingUrl")} className={inputCls} />
          </ActionForm>
          <p className="mt-2 text-xs text-bone-300">{t("order.shipmentHint")}</p>
        </Card>

        <Card title={t("order.paymentActions")}>
          <div className="space-y-6">
            {order.payment_method === "bank_transfer" && order.payment_status === "pending" ? (
              <ActionForm action={markTransferPaidAction} hidden={{ id: order.id }} submitLabel={t("order.markPaid")} variant="primary" confirm={t("order.confirmMarkPaid")} />
            ) : null}
            {order.payment_method === "stripe" && order.stripe_payment_intent_id && order.amount_refunded < order.total_gross ? (
              <ActionForm action={refundOrderAction} hidden={{ id: order.id }} submitLabel={t("order.refund")} confirm={t("order.confirmRefund")}>
                <input name="amount" inputMode="decimal" placeholder={t("order.refundAmount", { max: money(order.total_gross - order.amount_refunded) })} className={inputCls} />
              </ActionForm>
            ) : null}
            {order.payment_method === "bank_transfer" && order.payment_status === "paid" ? (
              <ActionForm action={markTransferRefundedAction} hidden={{ id: order.id }} submitLabel={t("order.markRefunded")} confirm={t("order.confirmMarkRefunded")} />
            ) : null}
            {order.payment_status === "paid" && !order.invoice_number ? (
              <ActionForm action={retryInvoiceAction} hidden={{ id: order.id }} submitLabel={t("order.retryInvoice")} />
            ) : null}
          </div>
        </Card>

        <Card title={t("order.notes")}>
          <ActionForm action={saveAdminNotesAction} hidden={{ id: order.id }} submitLabel={t("common.save")}>
            <textarea name="admin_notes" rows={5} defaultValue={order.admin_notes ?? ""} className={textareaCls} />
          </ActionForm>
          {order.withdrawals.length ? (
            <p className="mt-4 text-sm">
              <Link href="/admin/withdrawals" className="text-warning-text underline underline-offset-4">{t("order.hasWithdrawal", { count: order.withdrawals.length })}</Link>
            </p>
          ) : null}
        </Card>
      </div>
    </>
  );
}

export function generateStaticParams() {
  return [{ id: "00000000-0000-4000-8000-000000000000" }];
}
