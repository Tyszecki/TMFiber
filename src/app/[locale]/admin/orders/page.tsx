import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { CsvLink, Field, fieldCls, Pagination, ResultCount, SortHeader } from "@/components/admin/list-ui";
import { OrderStatusBadge } from "@/components/account/status-badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { loadProductOptions } from "@/lib/admin/customers.server";
import { adminT } from "@/lib/admin/i18n";
import { queryString } from "@/lib/admin/list-params";
import { orderFilterQuery, parseOrderFilters } from "@/lib/admin/orders-list";
import { queryOrders } from "@/lib/admin/orders-list.server";
import { toMajor } from "@/lib/pricing/money";
import { Constants } from "@/lib/supabase/database.types";

export default async function AdminOrders({ searchParams }: PageProps<"/[locale]/admin/orders">) {
  await connection(); // admin data is read at request time only (never during the build)
  const f = parseOrderFilters(await searchParams);
  const [{ orders, total, pages }, products, t, tStatus, format] = await Promise.all([
    queryOrders(f),
    loadProductOptions(),
    adminT(),
    getTranslations("OrderStatus"),
    getFormatter(),
  ]);
  const query = orderFilterQuery(f);
  const sortProps = { pathname: "/admin/orders" as const, query, sort: f.sort, dir: f.dir };

  return (
    <>
      <AdminPageTitle title={t("orders.title")}>
        <CsvLink href={`/api/admin/orders/csv${queryString(query)}`} label={t("common.exportCsv")} />
      </AdminPageTitle>
      <Card className="mb-6">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label={t("orders.search")} className="sm:col-span-2">
            <input name="q" defaultValue={f.q} placeholder={t("orders.searchHint")} className={`${fieldCls} w-full`} />
          </Field>
          <Field label={t("orders.status")}>
            <select name="status" defaultValue={f.status ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              {Constants.public.Enums.order_status.map((s) => <option key={s} value={s}>{tStatus(s)}</option>)}
            </select>
          </Field>
          <Field label={t("orders.paymentStatus")}>
            <select name="payment" defaultValue={f.payment ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              {Constants.public.Enums.payment_status.map((s) => <option key={s} value={s}>{t(`payment.${s}`)}</option>)}
            </select>
          </Field>
          <Field label={t("common.product")}>
            <select name="product" defaultValue={f.product ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              {products.map((p) => <option key={p.sku} value={p.sku}>{p.sku} – {p.name}</option>)}
            </select>
          </Field>
          <Field label={t("orders.amount")}>
            <span className="flex gap-2">
              <input name="min" defaultValue={f.min !== undefined ? toMajor(f.min) : ""} inputMode="decimal" placeholder={t("customers.from")} aria-label={t("customers.spentMin")} className={`${fieldCls} w-full min-w-0`} />
              <input name="max" defaultValue={f.max !== undefined ? toMajor(f.max) : ""} inputMode="decimal" placeholder={t("customers.to")} aria-label={t("customers.spentMax")} className={`${fieldCls} w-full min-w-0`} />
              <select name="currency" defaultValue={f.currency ?? ""} aria-label={t("customers.currency")} className={fieldCls}>
                <option value="">{t("common.all")}</option>
                <option value="PLN">PLN</option>
                <option value="EUR">EUR</option>
              </select>
            </span>
          </Field>
          <Field label={t("orders.customerType")}>
            <select name="type" defaultValue={f.type ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              <option value="consumer">{t("common.consumer")}</option>
              <option value="business">{t("common.business")}</option>
            </select>
          </Field>
          <Field label={t("orders.country")}>
            <input name="country" defaultValue={f.country ?? ""} maxLength={2} placeholder="PL" className={`${fieldCls} w-full uppercase`} />
          </Field>
          <Field label={t("orders.dateRange")}>
            <span className="flex gap-2">
              <input type="date" name="from" defaultValue={f.from ?? ""} aria-label={t("customers.from")} className={`${fieldCls} w-full min-w-0`} />
              <input type="date" name="to" defaultValue={f.to ?? ""} aria-label={t("customers.to")} className={`${fieldCls} w-full min-w-0`} />
            </span>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" name="flagged" value="1" defaultChecked={f.flagged} className="size-4 accent-sand-400" />
            {t("orders.onlyFlagged")}
          </label>
          {f.sort !== "date" ? <input type="hidden" name="sort" value={f.sort} /> : null}
          {f.dir !== "desc" ? <input type="hidden" name="dir" value={f.dir} /> : null}
          <div className="flex items-end gap-3 sm:col-span-2 xl:col-span-4">
            <Button type="submit" variant="primary" size="sm">{t("common.filter")}</Button>
            <Link href="/admin/orders" className="text-sm underline underline-offset-4">{t("common.clear")}</Link>
          </div>
        </form>
      </Card>

      <ResultCount>{t("orders.found", { count: total })}</ResultCount>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[60rem] text-sm">
          <thead>
            <tr className="border-b border-graphite-700 text-left text-bone-300">
              <SortHeader {...sortProps} column="number">{t("orders.col.number")}</SortHeader>
              <SortHeader {...sortProps} column="date">{t("orders.col.date")}</SortHeader>
              <th className="py-2 pr-3 font-normal">{t("orders.col.customer")}</th>
              <th className="py-2 pr-3 font-normal">{t("orders.col.products")}</th>
              <th className="py-2 pr-3 font-normal">{t("orders.col.country")}</th>
              <th className="py-2 pr-3 font-normal">{t("orders.col.status")}</th>
              <th className="py-2 pr-3 font-normal">{t("orders.col.payment")}</th>
              <SortHeader {...sortProps} column="total" className="text-right">{t("orders.col.total")}</SortHeader>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-graphite-700 align-top hover:bg-graphite-800">
                <td className="py-2 pr-3">
                  <Link href={{ pathname: "/admin/orders/[id]", params: { id: o.id } }} className="font-mono underline underline-offset-4">{o.number}</Link>
                  {Array.isArray(o.flags) && o.flags.length ? <span className="ml-2 text-warning-text" title={t("orders.flagged")}>⚑<span className="sr-only">{t("orders.flagged")}</span></span> : null}
                </td>
                <td className="py-2 pr-3 text-bone-300">{format.dateTime(new Date(o.created_at), { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="py-2 pr-3">
                  {o.company_name || o.email}
                  <span className="block text-xs text-bone-300">{o.company_name ? `${o.email} · ` : ""}{o.customer_type === "business" ? t("common.business") : t("common.consumer")}</span>
                </td>
                <td className="py-2 pr-3 font-mono text-xs">{o.order_items.map((i) => `${i.sku} × ${i.qty}`).join(", ") || "—"}</td>
                <td className="py-2 pr-3 font-mono">{o.shipping_country}</td>
                <td className="py-2 pr-3"><OrderStatusBadge status={o.status} /></td>
                <td className="py-2 pr-3 text-bone-300">{t(`payment.${o.payment_status}`)} · {t(`method.${o.payment_method}`)}</td>
                <td className="py-2 pr-3 text-right font-mono">{format.number(toMajor(o.total_gross), { style: "currency", currency: o.currency })}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length ? <p className="py-6 text-bone-300">{t("common.none")}</p> : null}
      </div>
      <Pagination
        pathname="/admin/orders"
        query={query}
        page={f.page}
        pages={pages}
        labels={{ prev: t("common.prev"), next: t("common.next"), page: t("common.page", { page: f.page, pages }), nav: t("common.pagination") }}
      />
    </>
  );
}
