import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { ActionForm, inputCls, textareaCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { Link } from "@/i18n/navigation";
import { updateWithdrawalAction } from "@/lib/admin/actions/misc";
import { adminT } from "@/lib/admin/i18n";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";

export default async function AdminWithdrawals() {
  await connection(); // admin data is read at request time only (never during the build)
  const [t, format, { data }] = await Promise.all([
    adminT(),
    getFormatter(),
    createAdminClient().from("withdrawals").select("*, orders(id, number, payment_method)").order("submitted_at", { ascending: false }).limit(100),
  ]);
  return (
    <>
      <AdminPageTitle title={t("withdrawals.title")} />
      <div className="space-y-4">
        {(data ?? []).map((w) => {
          const order = w.orders as unknown as { id: string; number: string; payment_method: string };
          return (
            <Card key={w.id}>
              <div className="grid gap-6 xl:grid-cols-2">
                <div className="space-y-2 text-sm">
                  <p>
                    <Link href={{ pathname: "/admin/orders/[id]", params: { id: order.id } }} className="font-mono underline underline-offset-4">{order.number}</Link>
                    <span className="ml-2 text-bone-300">{w.email}</span>
                  </p>
                  <p className="text-bone-300">{t("withdrawals.submitted")}: {format.dateTime(new Date(w.submitted_at), { dateStyle: "medium", timeStyle: "medium" })}</p>
                  <p className="font-mono">{(w.items as { sku: string; qty: number }[]).map((i) => `${i.sku} × ${i.qty}`).join(", ")}</p>
                  <p className="text-xs text-bone-300">{w.statement_text}</p>
                  <p className="text-xs text-bone-300">{w.confirmation_sent_at ? t("withdrawals.confirmationSent") : t("withdrawals.confirmationNotSent")}</p>
                  <p className="text-xs text-bone-300">{t("withdrawals.refundHint")}</p>
                </div>
                <ActionForm action={updateWithdrawalAction} hidden={{ id: w.id }} submitLabel={t("common.save")}>
                  <select name="status" defaultValue={w.status} className={inputCls}>
                    {Constants.public.Enums.withdrawal_status.map((st) => <option key={st} value={st}>{t(`withdrawalStatus.${st}`)}</option>)}
                  </select>
                  <textarea name="note" rows={3} defaultValue={w.note ?? ""} placeholder={t("order.notes")} className={textareaCls} />
                </ActionForm>
              </div>
            </Card>
          );
        })}
        {!data?.length ? <Card><p className="text-bone-300">{t("common.none")}</p></Card> : null}
      </div>
    </>
  );
}
