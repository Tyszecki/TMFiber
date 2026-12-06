import { getTranslations } from "next-intl/server";
import { User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BRAND_NAME } from "@/lib/brand";
import { Container } from "@/components/ui/container";
import { CartButton } from "./cart-button";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";
import { MAIN_NAV } from "./nav-items";

export async function Header() {
  const t = await getTranslations("Header");
  const tNav = await getTranslations("Nav");

  return (
    <header className="sticky top-0 z-30 border-b border-graphite-700 bg-graphite-900">
      <Container className="flex h-16 items-center gap-4">
        <Link
          href="/"
          className="font-display text-xl font-semibold uppercase tracking-[0.08em] text-bone-100"
          aria-label={t("homeLink", { brand: BRAND_NAME })}
        >
          {BRAND_NAME}
        </Link>

        <nav aria-label={tNav("mainLabel")} className="ml-8 hidden lg:block">
          <ul className="flex items-center gap-1">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded px-3 py-2 text-[0.95rem] font-medium text-bone-100 hover:bg-graphite-800 hover:text-sand-300"
                >
                  {tNav(item.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitcher />
          {/* Auth state arrives in stage 4; until then this always links to sign-in. */}
          <Link
            href="/account"
            className="inline-flex h-10 items-center gap-2 rounded px-2 text-sm text-bone-100 hover:bg-graphite-800"
          >
            <User className="size-5" strokeWidth={1.5} aria-hidden />
            <span className="hidden sm:inline">{t("login")}</span>
            <span className="sr-only sm:hidden">{t("login")}</span>
          </Link>
          <CartButton />
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
