import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { AdminPageTitle } from "@/components/admin/admin-shell";
import { OrderStatusBadge } from "@/components/account/status-badge";
import { Link } from "@/i18n/navigation";
import { adminT } from "@/lib/admin/i18n";
import { toMajor } from "@/lib/pricing/money";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants, type Enums } from "@/lib/supabase/database.types";

const selectCls = "h-10 rounded border border-graphite-700 bg-graphite-950 px-3 text-sm";

export default async function AdminOrders({ searchParams }: PageProps<"/[locale]/admin/orders">) {
  await connection(); // admin data is read at request time only (never during the build)
  const params = await searchParams;
  const status = Constants.public.Enums.order_status.find((s) => s === params.status) as Enums<"order_status"> | undefined;
  const country = typeof params.country === "string" && /^[A-Z]{2}$/.test(params.country) ? params.country : undefined;
  const type = params.type === "consumer" || params.type === "business" ? params.type : undefined;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";

  let query = createAdminClient()
    .from("orders")
    .select("id, number, email, company_name, status, payment_status, payment_method, customer_type, shipping_country, total_gross, currency, created_at, flags")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  if (country) query = query.eq("shipping_country", country);
  if (type) query = query.eq("customer_type", type);
  if (q) query = query.or(`number.ilike.%${q.replace(/[%,()]/g, "")}%,email.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const [{ data: orders }, t, tStatus, format] = await Promise.all([query, adminT(), (await import("next-intl/server")).getTranslations("OrderStatus"), getFormatter()]);

  return (
    <>
      <AdminPageTitle title={t("orders.title")} />
      <form className="mb-6 flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm">
          <span className="mb-1 block text-bone-300">{t("orders.search")}</span>
          <input name="q" defaultValue={q} className={selectCls} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-bone-300">{t("orders.status")}</span>
          <select name="status" defaultValue={status ?? ""} className={selectCls}>
            <option value="">{t("common.all")}</option>
            {Constants.public.Enums.order_status.map((s) => (
              <option key={s} value={s}>{tStatus(s)}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-bone-300">{t("orders.country")}</span>
          <input name="country" defaultValue={country ?? ""} maxLength={2} className={`${selectCls} w-20 uppercase`} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-bone-300">{t("orders.customerType")}</span>
          <select name="type" defaultValue={type ?? ""} className={selectCls}>
            <option value="">{t("common.all")}</option>
            <option value="consumer">{t("common.consumer")}</option>
            <option value="business">{t("common.business")}</option>
          </select>
        </label>
        <button type="submit" className="h-10 rounded border border-bone-300 px-4 text-sm">{t("common.filter")}</button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] text-sm">
          <thead>
            <tr className="border-b border-graphite-700 text-left text-bone-300">
              {["number", "date", "customer", "country", "status", "payment", "total"].map((c) => (
                <th key={c} className="py-2 pr-3 font-normal">{t(`orders.col.${c as "number"}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(orders ?? []).map((o) => (
              <tr key={o.id} className="border-b border-graphite-700 hover:bg-graphite-800">
                <td className="py-2 pr-3">
                  <Link href={{ pathname: "/admin/orders/[id]", params: { id: o.id } }} className="font-mono underline underline-offset-4">{o.number}</Link>
                  {Array.isArray(o.flags) && o.flags.length ? <span className="ml-2 text-warning-text" title={t("orders.flagged")}>⚑</span> : null}
                </td>
                <td className="py-2 pr-3 text-bone-300">{format.dateTime(new Date(o.created_at), { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="py-2 pr-3">{o.company_name || o.email}<span className="block text-xs text-bone-300">{o.customer_type === "business" ? t("common.business") : t("common.consumer")}</span></td>
                <td className="py-2 pr-3 font-mono">{o.shipping_country}</td>
                <td className="py-2 pr-3"><OrderStatusBadge status={o.status} /></td>
                <td className="py-2 pr-3 text-bone-300">{t(`payment.${o.payment_status}`)} · {t(`method.${o.payment_method}`)}</td>
                <td className="py-2 pr-3 text-right font-mono">{format.number(toMajor(o.total_gross), { style: "currency", currency: o.currency })}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders?.length ? <p className="py-6 text-bone-300">{t("common.none")}</p> : null}
      </div>
    </>
  );
}
