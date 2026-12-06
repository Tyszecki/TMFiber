import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { BRAND_NAME } from "@/lib/brand";
import { getPublicSettings } from "@/lib/settings/public";
import { Container } from "@/components/ui/container";
import { AccountLink, AccountLinkFallback } from "./account-link";
import { CartButton } from "./cart-button";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";
import { MAIN_NAV } from "./nav-items";

export async function Header() {
  const t = await getTranslations("Header");
  const tNav = await getTranslations("Nav");
  const { salesEnabled } = await getPublicSettings();

  return (
    <header className="sticky top-0 z-30 border-b border-graphite-700 bg-graphite-900">
      <Container className="flex h-16 items-center gap-4">
        <Link href="/" className="shrink-0" aria-label={t("homeLink", { brand: BRAND_NAME })}>
          <Image src="/brand/tmfiber-logo-compact.png" alt={BRAND_NAME} width={1030} height={382} priority className="h-12 w-auto" />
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
          <Suspense fallback={<AccountLinkFallback />}>
            <AccountLink />
          </Suspense>
          {salesEnabled ? <CartButton /> : null}
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
