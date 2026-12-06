import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ActionForm, inputCls, textareaCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { Link } from "@/i18n/navigation";
import { batchOrdersStatusAction, updateBatchAction } from "@/lib/admin/actions/batches";
import { loadBatch } from "@/lib/admin/batch-data.server";
import { adminT } from "@/lib/admin/i18n";
import { Constants } from "@/lib/supabase/database.types";

const NEXT_STATUSES = ["ordered_from_supplier", "in_transit_from_supplier", "customs", "ready_to_ship", "shipped", "delivered"] as const;

export default async function AdminBatch({ params }: PageProps<"/[locale]/admin/batches/[id]">) {
  await connection(); // admin data is read at request time only (never during the build)
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await loadBatch(id);
  if (!data) notFound();
  const [t, tStatus] = await Promise.all([adminT(), getTranslations("OrderStatus")]);
  const { batch, totals, orders } = data;
  return (
    <>
      <AdminPageTitle title={`${t("batches.batch")} ${batch.number}`}>
        <div className="flex gap-3 text-sm">
          <a href={`/api/admin/batches/${batch.id}/csv`} className="underline underline-offset-4">CSV</a>
          <a href={`/api/admin/batches/${batch.id}/pdf`} className="underline underline-offset-4">PDF</a>
        </div>
      </AdminPageTitle>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("batches.totals")}>
          <table className="w-full text-sm">
            <tbody>
              {totals.map((r) => (
                <tr key={r.sku} className="border-b border-graphite-700"><td className="py-1 font-mono">{r.sku}</td><td className="py-1">{r.name}</td><td className="py-1 text-right font-mono">{r.qty}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title={t("batches.settings")}>
          <ActionForm action={updateBatchAction} hidden={{ id: batch.id }} submitLabel={t("common.save")}>
            <select name="status" defaultValue={batch.status} className={inputCls}>
              {Constants.public.Enums.supplier_batch_status.map((s) => <option key={s} value={s}>{t(`batchStatus.${s}`)}</option>)}
            </select>
            <textarea name="notes" rows={3} defaultValue={batch.notes ?? ""} className={textareaCls} />
          </ActionForm>
        </Card>
        <Card title={t("batches.ordersInBatch")}>
          <ul className="space-y-1 text-sm">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={{ pathname: "/admin/orders/[id]", params: { id: o.id } }} className="font-mono underline underline-offset-4">{o.number}</Link>{" "}
                <span className="text-bone-300">{tStatus(o.status as "paid")}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t("batches.massStatus")}>
          <ActionForm action={batchOrdersStatusAction} hidden={{ id: batch.id }} submitLabel={t("batches.applyStatus")} confirm={t("batches.confirmMass")}>
            <select name="status" className={inputCls} defaultValue="ordered_from_supplier">
              {NEXT_STATUSES.map((s) => <option key={s} value={s}>{tStatus(s)}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="notify" defaultChecked className="accent-sand-400" /> {t("order.notify")}</label>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}

export function generateStaticParams() {
  return [{ id: "00000000-0000-4000-8000-000000000000" }];
}
