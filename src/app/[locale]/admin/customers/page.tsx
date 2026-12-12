import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { CsvLink, Field, fieldCls, Pagination, ResultCount, SortHeader } from "@/components/admin/list-ui";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import {
  CUSTOMER_DATE_FIELDS,
  CUSTOMER_SOURCES,
  customerFilterQuery,
  filterCustomers,
  parseCustomerFilters,
  PRODUCT_SCOPES,
  sortCustomers,
  type Currency,
} from "@/lib/admin/customers";
import { loadCustomers, loadProductOptions } from "@/lib/admin/customers.server";
import { adminT } from "@/lib/admin/i18n";
import { paginate, queryString } from "@/lib/admin/list-params";
import { toMajor } from "@/lib/pricing/money";

export default async function AdminCustomers({ searchParams }: PageProps<"/[locale]/admin/customers">) {
  await connection(); // admin data is read at request time only (never during the build)
  const f = parseCustomerFilters(await searchParams);
  const [t, format, all, products] = await Promise.all([adminT(), getFormatter(), loadCustomers(), loadProductOptions()]);
  const filtered = sortCustomers(filterCustomers(all, f), f);
  const { rows, page, pages, total } = paginate(filtered, f.page);
  const query = customerFilterQuery(f);
  const money = (minor: number, currency: Currency) => format.number(toMajor(minor), { style: "currency", currency });
  const date = (iso: string | null) => (iso ? format.dateTime(new Date(iso), { dateStyle: "medium" }) : "—");
  const sum = (c: Currency) => filtered.reduce((s, r) => s + r.spent[c], 0);
  const sortProps = { pathname: "/admin/customers" as const, query, sort: f.sort, dir: f.dir };

  return (
    <>
      <AdminPageTitle title={t("customers.title")}>
        <CsvLink href={`/api/admin/customers/csv${queryString(query)}`} label={t("common.exportCsv")} />
      </AdminPageTitle>

      <Card className="mb-6">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label={t("customers.search")} className="sm:col-span-2">
            <input name="q" defaultValue={f.q} placeholder={t("customers.searchHint")} className={`${fieldCls} w-full`} />
          </Field>
          <Field label={t("common.product")}>
            <select name="product" defaultValue={f.product ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              {products.map((p) => (
                <option key={p.sku} value={p.sku}>{p.sku} – {p.name}</option>
              ))}
            </select>
          </Field>
          <Field label={t("customers.productScope")}>
            <select name="scope" defaultValue={f.productScope} className={`${fieldCls} w-full`}>
              {PRODUCT_SCOPES.map((s) => <option key={s} value={s}>{t(`customers.scope.${s}`)}</option>)}
            </select>
          </Field>
          <Field label={t("customers.spent")}>
            <span className="flex gap-2">
              <input name="min" defaultValue={f.minSpent !== undefined ? toMajor(f.minSpent) : ""} inputMode="decimal" placeholder={t("customers.from")} aria-label={t("customers.spentMin")} className={`${fieldCls} w-full min-w-0`} />
              <input name="max" defaultValue={f.maxSpent !== undefined ? toMajor(f.maxSpent) : ""} inputMode="decimal" placeholder={t("customers.to")} aria-label={t("customers.spentMax")} className={`${fieldCls} w-full min-w-0`} />
              <select name="currency" defaultValue={f.currency} aria-label={t("customers.currency")} className={fieldCls}>
                <option value="PLN">PLN</option>
                <option value="EUR">EUR</option>
              </select>
            </span>
          </Field>
          <Field label={t("customers.source")}>
            <select name="source" defaultValue={f.source ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              {CUSTOMER_SOURCES.map((s) => <option key={s} value={s}>{t(`customers.sources.${s}`)}</option>)}
            </select>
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
          <Field label={t("customers.dateField")}>
            <select name="dateField" defaultValue={f.dateField} className={`${fieldCls} w-full`}>
              {CUSTOMER_DATE_FIELDS.map((d) => <option key={d} value={d}>{t(`customers.dates.${d}`)}</option>)}
            </select>
          </Field>
          <Field label={t("customers.dateRange")} className="sm:col-span-2 xl:col-span-1">
            <span className="flex gap-2">
              <input type="date" name="from" defaultValue={f.from ?? ""} aria-label={t("customers.from")} className={`${fieldCls} w-full min-w-0`} />
              <input type="date" name="to" defaultValue={f.to ?? ""} aria-label={t("customers.to")} className={`${fieldCls} w-full min-w-0`} />
            </span>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" name="admins" value="1" defaultChecked={f.admins} className="size-4 accent-sand-400" />
            {t("customers.onlyAdmins")}
          </label>
          {f.sort !== "activity" ? <input type="hidden" name="sort" value={f.sort} /> : null}
          {f.dir !== "desc" ? <input type="hidden" name="dir" value={f.dir} /> : null}
          <div className="flex items-end gap-3 sm:col-span-2 xl:col-span-4">
            <Button type="submit" variant="primary" size="sm">{t("common.filter")}</Button>
            <Link href="/admin/customers" className="text-sm underline underline-offset-4">{t("common.clear")}</Link>
          </div>
        </form>
      </Card>

      <ResultCount>
        {t("customers.found", { count: total, all: all.length })} · {t("customers.spentTotal")}: {money(sum("PLN"), "PLN")} + {money(sum("EUR"), "EUR")}
      </ResultCount>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[64rem] text-sm">
          <thead>
            <tr className="border-b border-graphite-700 text-left text-bone-300">
              <SortHeader {...sortProps} column="email">{t("customers.col.customer")}</SortHeader>
              <th className="py-2 pr-3 font-normal">{t("customers.col.type")}</th>
              <SortHeader {...sortProps} column="orders" className="text-right">{t("customers.col.orders")}</SortHeader>
              <SortHeader {...sortProps} column="spent" className="text-right">{t("customers.col.spent")}</SortHeader>
              <th className="py-2 pr-3 font-normal">{t("customers.col.products")}</th>
              <SortHeader {...sortProps} column="rfq" className="text-right">{t("customers.col.rfq")}</SortHeader>
              <SortHeader {...sortProps} column="activity">{t("customers.col.activity")}</SortHeader>
              <SortHeader {...sortProps} column="signup">{t("customers.since")}</SortHeader>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.key} className="border-b border-graphite-700 align-top hover:bg-graphite-800">
                <td className="py-2 pr-3">
                  {c.profileId ? (
                    <Link href={{ pathname: "/admin/customers/[id]", params: { id: c.profileId } }} className="underline underline-offset-4">{c.email || "—"}</Link>
                  ) : (
                    <span>{c.email || "—"}</span>
                  )}
                  {c.role === "admin" ? <span className="ml-2 rounded border border-sand-400 px-1.5 text-xs text-sand-400">{t("customers.adminBadge")}</span> : null}
                  <span className="block text-xs text-bone-300">{[c.name, c.company].filter(Boolean).join(" · ") || "—"}</span>
                  <span className="block text-xs text-bone-300">
                    {c.profileId ? t("customers.hasAccount") : t("customers.noAccount")}
                    {c.ordersCount ? <> · <Link href={{ pathname: "/admin/orders", query: { q: c.email } }} className="underline underline-offset-4">{t("customers.seeOrders")}</Link></> : null}
                    {c.rfqCount ? <> · <Link href={{ pathname: "/admin/rfq", query: { q: c.email } }} className="underline underline-offset-4">{t("customers.seeRfq")}</Link></> : null}
                  </span>
                </td>
                <td className="py-2 pr-3">
                  {c.customerType === "business" ? t("common.business") : t("common.consumer")}
                  <span className="block font-mono text-xs text-bone-300">{c.country || "—"}</span>
                </td>
                <td className="py-2 pr-3 text-right font-mono">{c.paidOrdersCount}/{c.ordersCount}</td>
                <td className="py-2 pr-3 text-right font-mono">
                  {c.spent.PLN || !c.spent.EUR ? <span className="block">{money(c.spent.PLN, "PLN")}</span> : null}
                  {c.spent.EUR ? <span className="block">{money(c.spent.EUR, "EUR")}</span> : null}
                </td>
                <td className="py-2 pr-3 font-mono text-xs">
                  {c.bought.length ? <span className="block">{t("customers.boughtShort")}: {c.bought.join(", ")}</span> : null}
                  {c.asked.length ? <span className="block text-bone-300">{t("customers.askedShort")}: {c.asked.join(", ")}</span> : null}
                  {!c.bought.length && !c.asked.length ? "—" : null}
                </td>
                <td className="py-2 pr-3 text-right font-mono">{c.rfqCount}{c.openRfqCount ? <span className="block text-xs whitespace-nowrap text-warning-text">{t("customers.openRfq", { count: c.openRfqCount })}</span> : null}</td>
                <td className="py-2 pr-3 whitespace-nowrap text-bone-300">{date(c.lastActivityAt)}</td>
                <td className="py-2 pr-3 whitespace-nowrap text-bone-300">{date(c.signupAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length ? <p className="py-6 text-bone-300">{t("common.none")}</p> : null}
      </div>
      <Pagination
        pathname="/admin/customers"
        query={query}
        page={page}
        pages={pages}
        labels={{ prev: t("common.prev"), next: t("common.next"), page: t("common.page", { page, pages }), nav: t("common.pagination") }}
      />
    </>
  );
}
