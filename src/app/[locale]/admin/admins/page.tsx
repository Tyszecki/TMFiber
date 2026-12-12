import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { ActionForm, inputCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { Link } from "@/i18n/navigation";
import { grantAdminByEmailAction, setUserRoleAction } from "@/lib/admin/actions/roles";
import { requireAdmin } from "@/lib/admin/guard.server";
import { adminT } from "@/lib/admin/i18n";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminAdmins() {
  await connection(); // admin data is read at request time only (never during the build)
  const me = await requireAdmin();
  const supabase = createAdminClient();
  const [t, format, { data: admins }, { data: log }] = await Promise.all([
    adminT(),
    getFormatter(),
    supabase.from("profiles").select("id, email, full_name, created_at").eq("role", "admin").order("created_at"),
    supabase.from("audit_log").select("id, actor_id, action, entity_type, entity_id, details, created_at").order("created_at", { ascending: false }).limit(100),
  ]);
  const actorIds = [...new Set((log ?? []).map((l) => l.actor_id).filter((x): x is string => Boolean(x)))];
  const { data: actors } = actorIds.length ? await supabase.from("profiles").select("id, email").in("id", actorIds) : { data: [] };
  const actorEmail = new Map((actors ?? []).map((a) => [a.id, a.email ?? a.id]));
  const roleLog = (log ?? []).filter((l) => l.action === "admin_granted" || l.action === "admin_revoked");
  const when = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "short", timeStyle: "short" });
  const actionLabel = (a: string) => (t.has(`auditAction.${a}` as never) ? t(`auditAction.${a}` as never) : a);
  const detailEmail = (d: unknown) => (d && typeof d === "object" && "email" in d ? String((d as { email: unknown }).email ?? "") : "");

  return (
    <>
      <AdminPageTitle title={t("admins.title")} />
      <p className="mb-6 max-w-3xl text-sm text-bone-300">{t("admins.intro")}</p>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("admins.current")}>
          <ul className="divide-y divide-graphite-700 text-sm">
            {(admins ?? []).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <Link href={{ pathname: "/admin/customers/[id]", params: { id: a.id } }} className="underline underline-offset-4">{a.email ?? a.id}</Link>
                  {a.id === me.id ? <span className="ml-2 text-xs text-sand-400">{t("admins.you")}</span> : null}
                  {a.full_name ? <span className="block text-xs text-bone-300">{a.full_name}</span> : null}
                </span>
                {a.id !== me.id && (admins?.length ?? 0) > 1 ? (
                  <ActionForm
                    action={setUserRoleAction}
                    hidden={{ id: a.id, role: "customer" }}
                    submitLabel={t("admins.revoke")}
                    confirm={t("admins.confirmRevoke", { email: a.email ?? "" })}
                    className="flex items-center gap-3"
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t("admins.grant")}>
          <ActionForm action={grantAdminByEmailAction} submitLabel={t("admins.grantButton")} confirm={t("admins.confirmGrant")}>
            <label className="block text-sm">
              <span className="mb-1 block text-bone-300">{t("admins.email")}</span>
              <input name="email" type="email" required autoComplete="off" className={inputCls} />
            </label>
            <p className="text-xs text-bone-300">{t("admins.grantHint")}</p>
          </ActionForm>
        </Card>

        <Card title={t("admins.history")}>
          {roleLog.length ? (
            <ul className="divide-y divide-graphite-700 text-sm">
              {roleLog.map((l) => (
                <li key={l.id} className="py-2">
                  <span className="text-bone-300">{when(l.created_at)}</span> · {actionLabel(l.action)}: <span className="font-medium">{detailEmail(l.details) || l.entity_id}</span>
                  <span className="block text-xs text-bone-300">{t("admins.by")}: {l.actor_id ? actorEmail.get(l.actor_id) ?? l.actor_id : t("admins.script")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-bone-300">{t("common.none")}</p>
          )}
        </Card>

        <Card title={t("admins.activity")}>
          {log?.length ? (
            <ul className="max-h-[32rem] divide-y divide-graphite-700 overflow-y-auto text-sm">
              {log.map((l) => (
                <li key={l.id} className="py-2">
                  <span className="text-bone-300">{when(l.created_at)}</span> · {actionLabel(l.action)}
                  <span className="block text-xs text-bone-300">
                    {l.actor_id ? actorEmail.get(l.actor_id) ?? l.actor_id : t("admins.script")}
                    {l.entity_type === "order" && l.entity_id ? <> · <Link href={{ pathname: "/admin/orders/[id]", params: { id: l.entity_id } }} className="underline underline-offset-4">{t("admins.open")}</Link></> : null}
                  </span>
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
