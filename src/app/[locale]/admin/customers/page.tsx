import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { AdminPageTitle } from "@/components/admin/admin-shell";
import { Link } from "@/i18n/navigation";
import { adminT } from "@/lib/admin/i18n";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminCustomers() {
  await connection(); // admin data is read at request time only (never during the build)
  const [t, format, { data }] = await Promise.all([
    adminT(),
    getFormatter(),
    createAdminClient().from("profiles").select("id, email, full_name, company_name, customer_type, role, created_at").order("created_at", { ascending: false }).limit(300),
  ]);
  return (
    <>
      <AdminPageTitle title={t("customers.title")} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead><tr className="border-b border-graphite-700 text-left text-bone-300"><th className="py-2 font-normal">{t("order.email")}</th><th className="py-2 font-normal">{t("customers.name")}</th><th className="py-2 font-normal">{t("orders.customerType")}</th><th className="py-2 font-normal">{t("customers.since")}</th></tr></thead>
          <tbody>
            {(data ?? []).map((c) => (
              <tr key={c.id} className="border-b border-graphite-700 hover:bg-graphite-800">
                <td className="py-2"><Link href={{ pathname: "/admin/customers/[id]", params: { id: c.id } }} className="underline underline-offset-4">{c.email ?? "—"}</Link>{c.role === "admin" ? <span className="ml-2 text-xs text-sand-400">admin</span> : null}</td>
                <td className="py-2">{[c.full_name, c.company_name].filter(Boolean).join(" · ") || "—"}</td>
                <td className="py-2">{c.customer_type === "business" ? t("common.business") : t("common.consumer")}</td>
                <td className="py-2 text-bone-300">{format.dateTime(new Date(c.created_at), { dateStyle: "medium" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
