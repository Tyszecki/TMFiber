import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { ActionForm, inputCls, textareaCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { replyRfqAction, updateRfqAction } from "@/lib/admin/actions/misc";
import { adminT } from "@/lib/admin/i18n";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";

export default async function AdminRfq() {
  await connection(); // admin data is read at request time only (never during the build)
  const [t, format, { data }] = await Promise.all([
    adminT(),
    getFormatter(),
    createAdminClient().from("rfq_requests").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  return (
    <>
      <AdminPageTitle title={t("rfq.title")} />
      <div className="space-y-4">
        {(data ?? []).map((r) => (
          <details key={r.id} className="rounded border border-graphite-700 bg-graphite-800 p-4" open={r.status === "new"}>
            <summary className="cursor-pointer">
              <span className="font-medium">{r.company_name}</span>
              <span className="ml-2 text-sm text-bone-300">{r.contact_name} · {r.country} · {format.dateTime(new Date(r.created_at), { dateStyle: "short", timeStyle: "short" })} · {t(`rfqStatus.${r.status}`)}</span>
            </summary>
            <div className="mt-4 grid gap-6 xl:grid-cols-2">
              <dl className="space-y-2 text-sm">
                <div><dt className="text-bone-300">{t("order.email")}</dt><dd><a href={`mailto:${r.email}`} className="underline underline-offset-4">{r.email}</a> {r.phone ? `· ${r.phone}` : ""}</dd></div>
                {r.vat_id ? <div><dt className="text-bone-300">{t("order.vatId")}</dt><dd className="font-mono">{r.vat_id}</dd></div> : null}
                <div><dt className="text-bone-300">{t("rfq.items")}</dt><dd className="font-mono">{(r.items as { sku: string; qty: number }[]).map((i) => `${i.sku} × ${i.qty}`).join(", ") || "—"}</dd></div>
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
        {!data?.length ? <Card><p className="text-bone-300">{t("common.none")}</p></Card> : null}
      </div>
    </>
  );
}
