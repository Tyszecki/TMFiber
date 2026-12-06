import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { Link } from "@/i18n/navigation";
import { adminT } from "@/lib/admin/i18n";
import { sumBySku, unbatchedPaidItems } from "@/lib/admin/queries.server";
import { goLiveStatus } from "@/lib/orders/go-live.server";
import { loadAllSettings } from "@/lib/orders/settings.server";
import { toMajor } from "@/lib/pricing/money";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminDashboard() {
  await connection(); // admin data is read at request time only (never during the build)
  const supabase = createAdminClient();
  const [t, format, paid, held, rfq, withdrawals, toOrder, missing, settings] = await Promise.all([
    adminT(),
    getFormatter(),
    supabase.from("orders").select("id, number, total_gross, currency, created_at").eq("status", "paid").order("created_at", { ascending: false }).limit(10),
    supabase.from("orders").select("id, number, flags, created_at").eq("status", "verification_hold").order("created_at"),
    supabase.from("rfq_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("withdrawals").select("id", { count: "exact", head: true }).eq("status", "received"),
    unbatchedPaidItems(),
    goLiveStatus(),
    loadAllSettings(),
  ]);
  const skuTotals = sumBySku(toOrder.flatMap((o) => o.items));

  return (
    <>
      <AdminPageTitle title={t("dashboard.title")} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("dashboard.goLive")}>
          <p className="mb-4 text-sm">
            {settings.public.salesEnabled ? (
              <span className="text-success-text">{t("dashboard.salesOn")}</span>
            ) : (
              <span className="text-warning-text">{t("dashboard.salesOff")}</span>
            )}{" "}
            <Link href="/admin/settings" className="underline underline-offset-4">{t("dashboard.salesChange")}</Link>
          </p>
          {missing.length ? (
            <ul className="space-y-2 text-sm">
              {missing.map((m) => (
                <li key={m} className="flex gap-2">
                  <span className="text-warning-text" aria-hidden>✗</span>
                  {t(`goLive.${m}`)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-success-text">{t("dashboard.goLiveReady")}</p>
          )}
        </Card>

        <Card title={t("dashboard.counters")}>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-bone-300">{t("dashboard.newPaid")}</dt><dd className="font-mono text-2xl">{paid.data?.length ?? 0}</dd></div>
            <div><dt className="text-bone-300">{t("dashboard.held")}</dt><dd className="font-mono text-2xl">{held.data?.length ?? 0}</dd></div>
            <div><dt className="text-bone-300"><Link href="/admin/rfq" className="underline underline-offset-4">{t("dashboard.rfq")}</Link></dt><dd className="font-mono text-2xl">{rfq.count ?? 0}</dd></div>
            <div><dt className="text-bone-300"><Link href="/admin/withdrawals" className="underline underline-offset-4">{t("dashboard.withdrawals")}</Link></dt><dd className="font-mono text-2xl">{withdrawals.count ?? 0}</dd></div>
          </dl>
        </Card>

        <Card title={t("dashboard.heldList")}>
          {held.data?.length ? (
            <ul className="divide-y divide-graphite-700 text-sm">
              {held.data.map((o) => (
                <li key={o.id} className="py-2">
                  <Link href={{ pathname: "/admin/orders/[id]", params: { id: o.id } }} className="font-mono underline underline-offset-4">{o.number}</Link>
                  <span className="ml-2 text-bone-300">{(o.flags as { code: string }[]).map((f) => t(`flags.${f.code as "vat_id_invalid"}`)).join(", ")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-bone-300">{t("common.none")}</p>
          )}
        </Card>

        <Card title={t("dashboard.toOrder")}>
          {skuTotals.length ? (
            <>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-bone-300"><th className="py-1 font-normal">SKU</th><th className="py-1 font-normal">{t("common.product")}</th><th className="py-1 text-right font-normal">{t("common.qty")}</th></tr></thead>
                <tbody>
                  {skuTotals.map((r) => (
                    <tr key={r.sku} className="border-t border-graphite-700"><td className="py-1 font-mono">{r.sku}</td><td className="py-1">{r.name}</td><td className="py-1 text-right font-mono">{r.qty}</td></tr>
                  ))}
                </tbody>
              </table>
              <Link href="/admin/batches" className="mt-4 inline-block text-sm text-sand-400 underline underline-offset-4">{t("dashboard.createBatch")}</Link>
            </>
          ) : (
            <p className="text-sm text-bone-300">{t("common.none")}</p>
          )}
        </Card>

        <Card title={t("dashboard.newPaidList")} className="xl:col-span-2">
          {paid.data?.length ? (
            <ul className="divide-y divide-graphite-700 text-sm">
              {paid.data.map((o) => (
                <li key={o.id} className="flex justify-between gap-4 py-2">
                  <Link href={{ pathname: "/admin/orders/[id]", params: { id: o.id } }} className="font-mono underline underline-offset-4">{o.number}</Link>
                  <span className="text-bone-300">{format.dateTime(new Date(o.created_at), { dateStyle: "short", timeStyle: "short" })}</span>
                  <span className="font-mono">{format.number(toMajor(o.total_gross), { style: "currency", currency: o.currency })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-bone-300">{t("common.none")}</p>
          )}
        </Card>
      </div>
    </>
  );
}
