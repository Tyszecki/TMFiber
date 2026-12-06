import type { Metadata } from "next";
import { Suspense } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AccountShell, AccountSkeleton, requireUser } from "@/components/account/account-shell";
import { OrderStatusBadge } from "@/components/account/status-badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getMyOrders } from "@/lib/account/queries.server";
import { toMajor } from "@/lib/pricing/money";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("account"), robots: { index: false } };
}

async function OrdersContent() {
  const user = await requireUser();
  const [t, format, orders] = await Promise.all([getTranslations("Account"), getFormatter(), getMyOrders()]);
  return (
    <AccountShell user={user} active="/account" title={t("ordersTitle")}>
      {!user.emailConfirmed ? <p className="mb-6 rounded border border-warning/60 p-3 text-sm">{t("confirmEmail")}</p> : null}
      {orders.length ? (
        <ul className="divide-y divide-graphite-700 border-y border-graphite-700">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={{ pathname: "/account/orders/[number]", params: { number: o.number } }}
                className="grid gap-2 py-4 hover:bg-graphite-800 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:px-3"
              >
                <span>
                  <span className="font-mono font-tabular">{o.number}</span>
                  <span className="ml-3 text-sm text-bone-300">{format.dateTime(new Date(o.created_at), { dateStyle: "medium" })}</span>
                </span>
                <OrderStatusBadge status={o.status} />
                <span className="font-mono font-tabular sm:text-right">
                  {format.number(toMajor(o.total_gross), { style: "currency", currency: o.currency })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded border border-graphite-700 bg-graphite-800 p-6">
          <p className="text-bone-300">{t("noOrders")}</p>
          <Button asChild className="mt-4">
            <Link href="/shop">{t("goShopping")}</Link>
          </Button>
        </div>
      )}
    </AccountShell>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <OrdersContent />
    </Suspense>
  );
}
