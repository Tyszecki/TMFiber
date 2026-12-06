import { getLocale, getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";
import { Link, redirect } from "@/i18n/navigation";
import type { AppLocale, AppPathname } from "@/i18n/routing";
import { signOutAction } from "@/lib/auth/actions";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/user.server";

const NAV = [
  { href: "/account", key: "navOrders" },
  { href: "/account/addresses", key: "navAddresses" },
  { href: "/account/company", key: "navProfile" },
  { href: "/account/privacy", key: "navPrivacy" },
] as const satisfies ReadonlyArray<{ href: AppPathname; key: string }>;

/** Signed-in user or redirect to the login page. Call inside <Suspense>. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const locale = (await getLocale()) as AppLocale;
    redirect({ href: "/account/login", locale });
  }
  return user as CurrentUser;
}

export async function AccountShell({
  user,
  active,
  title,
  children,
}: {
  user: CurrentUser;
  active: (typeof NAV)[number]["href"] | null;
  title: string;
  children: React.ReactNode;
}) {
  const t = await getTranslations("Account");
  const locale = await getLocale();
  return (
    <Container className="grid gap-10 py-12 lg:grid-cols-[14rem_1fr]">
      <aside>
        <TechLabel>{t("label")}</TechLabel>
        <p className="mt-2 truncate text-sm text-bone-300" title={user.email}>
          {user.email}
        </p>
        <nav aria-label={t("navLabel")} className="mt-6">
          <ul className="space-y-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active === item.href ? "page" : undefined}
                  className="block rounded px-3 py-2 hover:bg-graphite-800 aria-[current=page]:bg-graphite-800 aria-[current=page]:text-sand-300"
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
            <li>
              <form action={signOutAction}>
                <input type="hidden" name="locale" value={locale} />
                <button type="submit" className="w-full rounded px-3 py-2 text-left text-bone-300 hover:bg-graphite-800">
                  {t("signOut")}
                </button>
              </form>
            </li>
          </ul>
        </nav>
      </aside>
      <div>
        <h1 className="mb-8 text-3xl">{title}</h1>
        {children}
      </div>
    </Container>
  );
}

export function AccountSkeleton() {
  return (
    <Container className="py-12" aria-busy="true">
      <div className="h-96 rounded border border-graphite-700 bg-graphite-800" />
    </Container>
  );
}
