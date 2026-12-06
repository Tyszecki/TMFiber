import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getFormatter } from "next-intl/server";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { OrderStatusBadge } from "@/components/account/status-badge";
import { Link } from "@/i18n/navigation";
import { adminT } from "@/lib/admin/i18n";
import { toMajor } from "@/lib/pricing/money";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminCustomer({ params }: PageProps<"/[locale]/admin/customers/[id]">) {
  await connection(); // admin data is read at request time only (never during the build)
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = createAdminClient();
  const [{ data: c }, { data: orders }, { data: addresses }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("orders").select("id, number, status, total_gross, currency, created_at").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("addresses").select("*").eq("user_id", id),
  ]);
  if (!c) notFound();
  const [t, format] = await Promise.all([adminT(), getFormatter()]);
  return (
    <>
      <AdminPageTitle title={c.email ?? c.id} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("customers.profile")}>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-bone-300">{t("customers.name")}</dt><dd>{c.full_name ?? "—"}</dd></div>
            <div><dt className="text-bone-300">{t("order.phone")}</dt><dd>{c.phone ?? "—"}</dd></div>
            <div><dt className="text-bone-300">{t("order.company")}</dt><dd>{c.company_name ?? "—"} {c.vat_id ? `(${c.vat_id})` : ""}</dd></div>
            <div><dt className="text-bone-300">{t("order.locale")}</dt><dd className="uppercase">{c.preferred_locale}</dd></div>
          </dl>
          {addresses?.length ? (
            <ul className="mt-4 space-y-2 text-sm">
              {addresses.map((a) => <li key={a.id}>{a.full_name}, {a.street}, {a.postal_code} {a.city}, {a.country_code}</li>)}
            </ul>
          ) : null}
        </Card>
        <Card title={t("nav.orders")}>
          <ul className="divide-y divide-graphite-700 text-sm">
            {(orders ?? []).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <Link href={{ pathname: "/admin/orders/[id]", params: { id: o.id } }} className="font-mono underline underline-offset-4">{o.number}</Link>
                <OrderStatusBadge status={o.status} />
                <span className="font-mono">{format.number(toMajor(o.total_gross), { style: "currency", currency: o.currency })}</span>
              </li>
            ))}
          </ul>
          {!orders?.length ? <p className="text-sm text-bone-300">{t("common.none")}</p> : null}
        </Card>
      </div>
    </>
  );
}

export function generateStaticParams() {
  return [{ id: "00000000-0000-4000-8000-000000000000" }];
}
