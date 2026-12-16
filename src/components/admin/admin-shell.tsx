import { Suspense } from "react";
import { NextIntlClientProvider } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppPathname } from "@/i18n/routing";
import { adminT, loadAdminMessages } from "@/lib/admin/i18n";
import { requireAdmin } from "@/lib/admin/guard.server";
import { getMessagesFor } from "@/lib/email/translator";

const NAV = [
  { href: "/admin", key: "nav.dashboard" },
  { href: "/admin/analytics", key: "nav.analytics" },
  { href: "/admin/orders", key: "nav.orders" },
  { href: "/admin/batches", key: "nav.batches" },
  { href: "/admin/products", key: "nav.products" },
  { href: "/admin/prices", key: "nav.prices" },
  { href: "/admin/rfq", key: "nav.rfq" },
  { href: "/admin/withdrawals", key: "nav.withdrawals" },
  { href: "/admin/customers", key: "nav.customers" },
  { href: "/admin/admins", key: "nav.admins" },
  { href: "/admin/settings", key: "nav.settings" },
] as const satisfies ReadonlyArray<{ href: AppPathname; key: string }>;

/** Admin chrome. Checks the admin role first – non-admins get a 404. */
export async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [t, adminMessages, plMessages] = await Promise.all([adminT(), loadAdminMessages(), getMessagesFor("pl")]);
  return (
    <NextIntlClientProvider locale="pl" messages={{ ...plMessages, ...adminMessages }}>
      <div lang="pl" className="grid min-h-dvh lg:grid-cols-[15rem_1fr]">
        <aside className="border-b border-graphite-700 bg-graphite-950 p-4 lg:border-r lg:border-b-0">
          <Link href="/admin" className="font-display text-xl tracking-[0.04em]">
            {t("brand")}
          </Link>
          <p className="tech-label mt-1">{t("label")}</p>
          <nav aria-label={t("nav.label")} className="mt-6">
            <ul className="flex flex-wrap gap-1 lg:flex-col">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="block rounded px-3 py-2 text-sm hover:bg-graphite-800">
                    {t(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-8 border-t border-graphite-700 pt-4 text-xs text-bone-300">
            <p className="truncate">{user.email}</p>
            <Link href="/" className="mt-2 inline-block underline underline-offset-4">
              {t("toShop")}
            </Link>
          </div>
        </aside>
        <main id="content" className="min-w-0 p-4 lg:p-8">
          <Suspense fallback={<div className="h-64 rounded border border-graphite-700 bg-graphite-800" aria-busy="true" />}>{children}</Suspense>
        </main>
      </div>
    </NextIntlClientProvider>
  );
}

export function AdminPageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl">{title}</h1>
      {children}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded border border-graphite-700 bg-graphite-800 p-5 ${className}`}>
      {title ? <h2 className="mb-4 text-lg">{title}</h2> : null}
      {children}
    </section>
  );
}
