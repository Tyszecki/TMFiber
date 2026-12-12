import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { ActionForm, inputCls, textareaCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { CsvLink, Field, fieldCls, Pagination, ResultCount } from "@/components/admin/list-ui";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { replyRfqAction, updateRfqAction } from "@/lib/admin/actions/misc";
import { loadProductOptions } from "@/lib/admin/customers.server";
import { adminT } from "@/lib/admin/i18n";
import { queryString } from "@/lib/admin/list-params";
import { parseRfqFilters, rfqFilterQuery } from "@/lib/admin/rfq-list";
import { queryRfqs } from "@/lib/admin/rfq-list.server";
import { Constants } from "@/lib/supabase/database.types";

export default async function AdminRfq({ searchParams }: PageProps<"/[locale]/admin/rfq">) {
  await connection(); // admin data is read at request time only (never during the build)
  const f = parseRfqFilters(await searchParams);
  const [t, format, { rfqs: data, total, pages }, products] = await Promise.all([adminT(), getFormatter(), queryRfqs(f), loadProductOptions()]);
  const query = rfqFilterQuery(f);
  return (
    <>
      <AdminPageTitle title={t("rfq.title")}>
        <CsvLink href={`/api/admin/rfq/csv${queryString(query)}`} label={t("common.exportCsv")} />
      </AdminPageTitle>
      <Card className="mb-6">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label={t("rfq.search")} className="sm:col-span-2">
            <input name="q" defaultValue={f.q} placeholder={t("rfq.searchHint")} className={`${fieldCls} w-full`} />
          </Field>
          <Field label={t("orders.status")}>
            <select name="status" defaultValue={f.status ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              {Constants.public.Enums.rfq_status.map((st) => <option key={st} value={st}>{t(`rfqStatus.${st}`)}</option>)}
            </select>
          </Field>
          <Field label={t("common.product")}>
            <select name="product" defaultValue={f.product ?? ""} className={`${fieldCls} w-full`}>
              <option value="">{t("common.all")}</option>
              {products.map((p) => <option key={p.sku} value={p.sku}>{p.sku} – {p.name}</option>)}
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
          <Field label={t("common.sort")}>
            <select name="sort" defaultValue={`${f.sort}`} className={`${fieldCls} w-full`}>
              <option value="date">{t("rfq.sortDate")}</option>
              <option value="company">{t("rfq.sortCompany")}</option>
            </select>
          </Field>
          <Field label={t("common.order")}>
            <select name="dir" defaultValue={f.dir} className={`${fieldCls} w-full`}>
              <option value="desc">{t("common.desc")}</option>
              <option value="asc">{t("common.asc")}</option>
            </select>
          </Field>
          <div className="flex items-end gap-3 sm:col-span-2 xl:col-span-4">
            <Button type="submit" variant="primary" size="sm">{t("common.filter")}</Button>
            <Link href="/admin/rfq" className="text-sm underline underline-offset-4">{t("common.clear")}</Link>
          </div>
        </form>
      </Card>
      <ResultCount>{t("rfq.found", { count: total })}</ResultCount>
      <div className="space-y-4">
        {data.map((r) => (
          <details key={r.id} className="rounded border border-graphite-700 bg-graphite-800 p-4" open={r.status === "new" && data.length <= 10}>
            <summary className="cursor-pointer">
              <span className="font-medium">{r.company_name}</span>
              <span className="ml-2 text-sm text-bone-300">{r.contact_name} · {r.country} · {format.dateTime(new Date(r.created_at), { dateStyle: "short", timeStyle: "short" })} · {t(`rfqStatus.${r.status}`)}</span>
            </summary>
            <div className="mt-4 grid gap-6 xl:grid-cols-2">
              <dl className="space-y-2 text-sm">
                <div><dt className="text-bone-300">{t("order.email")}</dt><dd><a href={`mailto:${r.email}`} className="underline underline-offset-4">{r.email}</a> {r.phone ? `· ${r.phone}` : ""} · <Link href={{ pathname: "/admin/customers", query: { q: r.email } }} className="underline underline-offset-4">{t("rfq.customerCard")}</Link></dd></div>
                {r.vat_id ? <div><dt className="text-bone-300">{t("order.vatId")}</dt><dd className="font-mono">{r.vat_id}</dd></div> : null}
                <div><dt className="text-bone-300">{t("rfq.items")}</dt><dd className="font-mono">{((Array.isArray(r.items) ? r.items : []) as { sku: string; qty: number }[]).map((i) => `${i.sku} × ${i.qty}`).join(", ") || "—"}</dd></div>
                {r.end_user ? <div><dt className="text-bone-300">{t("order.endUser")}</dt><dd>{r.end_user}</dd></div> : null}
                {r.intended_use ? <div><dt className="text-bone-300">{t("rfq.intendedUse")}</dt><dd>{r.intended_use}</dd></div> : null}
                {r.message ? <div><dt className="text-bone-300">{t("rfq.message")}</dt><dd className="whitespace-pre-line">{r.message}</dd></div> : null}
                <div><dt className="text-bone-300">{t("order.locale")}</dt><dd className="uppercase">{r.locale}</dd></div>
              </dl>
              <div className="space-y-6">
                <ActionForm action={updateRfqAction} hidden={{ id: r.id }} submitLabel={t("common.save")}>
                  <select name="status" defaultValue={r.status} className={inputCls}>
                    {Constants.public.Enums.rfq_status.map((st) => <option key={st} value={st}>{t(`rfqStatus.${st}`)}</option>)}
                  </select>
                  <textarea name="admin_notes" rows={3} defaultValue={r.admin_notes ?? ""} placeholder={t("order.notes")} className={textareaCls} />
                </ActionForm>
                <ActionForm action={replyRfqAction} hidden={{ id: r.id }} submitLabel={t("rfq.send")} variant="primary">
                  <input name="subject" required defaultValue={t("rfq.defaultSubject")} className={inputCls} aria-label={t("rfq.subject")} />
                  <textarea name="body" required rows={6} placeholder={t("rfq.replyPlaceholder")} className={textareaCls} aria-label={t("rfq.reply")} />
                </ActionForm>
              </div>
            </div>
          </details>
        ))}
        {!data.length ? <Card><p className="text-bone-300">{t("common.none")}</p></Card> : null}
      </div>
      <Pagination
        pathname="/admin/rfq"
        query={query}
        page={f.page}
        pages={pages}
        labels={{ prev: t("common.prev"), next: t("common.next"), page: t("common.page", { page: f.page, pages }), nav: t("common.pagination") }}
      />
    </>
  );
}
