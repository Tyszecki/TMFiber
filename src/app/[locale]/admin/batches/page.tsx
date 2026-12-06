import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { createBatchAction } from "@/lib/admin/actions/batches";
import { adminT } from "@/lib/admin/i18n";
import { unbatchedPaidItems } from "@/lib/admin/queries.server";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminBatches() {
  await connection(); // admin data is read at request time only (never during the build)
  const [t, format, orders, { data: batches }] = await Promise.all([
    adminT(),
    getFormatter(),
    unbatchedPaidItems(),
    createAdminClient().from("supplier_batches").select("id, number, status, created_at, ordered_at").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <>
      <AdminPageTitle title={t("batches.title")} />
      <Card title={t("batches.create")}>
        {orders.length ? (
          <form action={createBatchAction} className="space-y-4">
            <ul className="divide-y divide-graphite-700 text-sm">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 py-2">
                  <input type="checkbox" name="orderId" value={o.id} defaultChecked id={`o-${o.id}`} className="accent-sand-400" />
                  <label htmlFor={`o-${o.id}`} className="font-mono">{o.number}</label>
                  <span className="text-bone-300">{format.dateTime(new Date(o.created_at), { dateStyle: "short" })}</span>
                  <span className="text-bone-300">{o.items.map((i) => `${i.sku} × ${i.qty}`).join(", ")}</span>
                </li>
              ))}
            </ul>
            <textarea name="notes" rows={2} placeholder={t("batches.notes")} className="w-full rounded border border-graphite-700 bg-graphite-950 p-3 text-sm" />
            <Button type="submit" size="sm">{t("batches.createButton")}</Button>
          </form>
        ) : (
          <p className="text-sm text-bone-300">{t("batches.nothing")}</p>
        )}
      </Card>
      <Card title={t("batches.list")} className="mt-6">
        <ul className="divide-y divide-graphite-700 text-sm">
          {(batches ?? []).map((b) => (
            <li key={b.id} className="flex flex-wrap gap-4 py-2">
              <Link href={{ pathname: "/admin/batches/[id]", params: { id: b.id } }} className="font-mono underline underline-offset-4">{b.number}</Link>
              <span>{t(`batchStatus.${b.status}`)}</span>
              <span className="text-bone-300">{format.dateTime(new Date(b.created_at), { dateStyle: "medium" })}</span>
            </li>
          ))}
        </ul>
        {!batches?.length ? <p className="text-sm text-bone-300">{t("common.none")}</p> : null}
      </Card>
    </>
  );
}
