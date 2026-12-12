import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getFormatter } from "next-intl/server";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { OrderStatusBadge } from "@/components/account/status-badge";
import { Link } from "@/i18n/navigation";
import { setUserRoleAction } from "@/lib/admin/actions/roles";
import { requireAdmin } from "@/lib/admin/guard.server";
import { adminT } from "@/lib/admin/i18n";
import { toMajor } from "@/lib/pricing/money";
import { createAdminClient } from "@/lib/supabase/admin";

const PAID = new Set(["paid", "partially_refunded"]);

export default async function AdminCustomer({ params }: PageProps<"/[locale]/admin/customers/[id]">) {
  await connection(); // admin data is read at request time only (never during the build)
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAdmin();
  const supabase = createAdminClient();
  const { data: c } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const email = (c.email ?? "").toLowerCase();
  const [{ data: ownOrders }, { data: guestOrders }, { data: addresses }, { data: rfqs }, { count: adminCount }, t, format] = await Promise.all([
    supabase.from("orders").select("id, number, status, payment_status, total_gross, amount_refunded, currency, created_at, order_items(sku, qty)").eq("user_id", id).order("created_at", { ascending: false }),
    email
      ? supabase.from("orders").select("id, number, status, payment_status, total_gross, amount_refunded, currency, created_at, order_items(sku, qty)").is("user_id", null).ilike("email", email.replace(/[%_\\]/g, "\\$&")).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase.from("addresses").select("*").eq("user_id", id),
    email ? supabase.from("rfq_requests").select("id, company_name, status, created_at, items").ilike("email", email.replace(/[%_\\]/g, "\\$&")).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin"),
    adminT(),
    getFormatter(),
  ]);
  const orders = [...(ownOrders ?? []), ...(guestOrders ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const spent = { PLN: 0, EUR: 0 };
  const bought = new Map<string, number>();
  for (const o of orders) {
    if (!PAID.has(o.payment_status)) continue;
    spent[o.currency] += Math.max(0, o.total_gross - o.amount_refunded);
    for (const i of o.order_items) bought.set(i.sku, (bought.get(i.sku) ?? 0) + i.qty);
  }
  const money = (minor: number, currency: "PLN" | "EUR") => format.number(toMajor(minor), { style: "currency", currency });
  const isMe = me.id === c.id;
  const isAdmin = c.role === "admin";

  return (
    <>
      <AdminPageTitle title={c.email ?? c.id}>
        <Link href="/admin/customers" className="text-sm underline underline-offset-4">{t("customers.back")}</Link>
      </AdminPageTitle>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("customers.profile")}>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-bone-300">{t("customers.name")}</dt><dd>{c.full_name ?? "—"}</dd></div>
            <div><dt className="text-bone-300">{t("order.phone")}</dt><dd>{c.phone ?? "—"}</dd></div>
            <div><dt className="text-bone-300">{t("order.company")}</dt><dd>{c.company_name ?? "—"} {c.vat_id ? `(${c.vat_id})` : ""}</dd></div>
            <div><dt className="text-bone-300">{t("orders.customerType")}</dt><dd>{c.customer_type === "business" ? t("common.business") : t("common.consumer")}</dd></div>
            <div><dt className="text-bone-300">{t("order.locale")}</dt><dd className="uppercase">{c.preferred_locale}</dd></div>
            <div><dt className="text-bone-300">{t("customers.since")}</dt><dd>{format.dateTime(new Date(c.created_at), { dateStyle: "medium" })}</dd></div>
          </dl>
          {addresses?.length ? (
            <ul className="mt-4 space-y-2 text-sm">
              {addresses.map((a) => <li key={a.id}>{a.full_name}, {a.street}, {a.postal_code} {a.city}, {a.country_code}</li>)}
            </ul>
          ) : null}
        </Card>

        <Card title={t("customers.summary")}>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-bone-300">{t("nav.orders")}</dt><dd className="font-mono text-2xl">{orders.length}</dd></div>
            <div><dt className="text-bone-300">{t("customers.col.rfq")}</dt><dd className="font-mono text-2xl">{rfqs?.length ?? 0}</dd></div>
            <div className="col-span-2"><dt className="text-bone-300">{t("customers.col.spent")}</dt><dd className="font-mono text-2xl">{money(spent.PLN, "PLN")} · {money(spent.EUR, "EUR")}</dd></div>
          </dl>
          {bought.size ? (
            <p className="mt-4 text-sm"><span className="text-bone-300">{t("customers.bought")}: </span><span className="font-mono">{[...bought].map(([s, q]) => `${s} × ${q}`).join(", ")}</span></p>
          ) : null}
        </Card>

        <Card title={t("nav.orders")}>
          <ul className="divide-y divide-graphite-700 text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <Link href={{ pathname: "/admin/orders/[id]", params: { id: o.id } }} className="font-mono underline underline-offset-4">{o.number}</Link>
                <span className="text-bone-300">{format.dateTime(new Date(o.created_at), { dateStyle: "short" })}</span>
                <OrderStatusBadge status={o.status} />
                <span className="font-mono">{money(o.total_gross, o.currency)}</span>
              </li>
            ))}
          </ul>
          {!orders.length ? <p className="text-sm text-bone-300">{t("common.none")}</p> : null}
        </Card>

        <Card title={t("nav.rfq")}>
          <ul className="divide-y divide-graphite-700 text-sm">
            {(rfqs ?? []).map((r) => (
              <li key={r.id} className="py-2">
                <Link href={{ pathname: "/admin/rfq", query: { q: c.email ?? "" } }} className="underline underline-offset-4">{r.company_name}</Link>
                <span className="ml-2 text-bone-300">{format.dateTime(new Date(r.created_at), { dateStyle: "short" })} · {t(`rfqStatus.${r.status}`)}</span>
                <span className="block font-mono text-xs">{((Array.isArray(r.items) ? r.items : []) as { sku?: string; qty?: number }[]).map((i) => `${i.sku} × ${i.qty}`).join(", ")}</span>
              </li>
            ))}
          </ul>
          {!rfqs?.length ? <p className="text-sm text-bone-300">{t("common.none")}</p> : null}
        </Card>

        <Card title={t("admins.roleCard")} className="xl:col-span-2">
          <p className="mb-4 text-sm">
            {isAdmin ? t("admins.isAdmin") : t("admins.isCustomer")}
          </p>
          {isMe ? (
            <p className="text-sm text-bone-300">{t("errors.self")}</p>
          ) : isAdmin ? (
            (adminCount ?? 0) > 1 ? (
              <ActionForm action={setUserRoleAction} hidden={{ id: c.id, role: "customer" }} submitLabel={t("admins.revoke")} confirm={t("admins.confirmRevoke", { email: c.email ?? "" })} />
            ) : (
              <p className="text-sm text-bone-300">{t("errors.last_admin")}</p>
            )
          ) : (
            <ActionForm action={setUserRoleAction} hidden={{ id: c.id, role: "admin" }} submitLabel={t("admins.grantButton")} confirm={t("admins.confirmGrantTo", { email: c.email ?? "" })} />
          )}
        </Card>
      </div>
    </>
  );
}

export function generateStaticParams() {
  return [{ id: "00000000-0000-4000-8000-000000000000" }];
}
