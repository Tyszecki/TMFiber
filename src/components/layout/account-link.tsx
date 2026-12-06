import { getTranslations } from "next-intl/server";
import { User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/user.server";
import { CartSync } from "./cart-sync";

const cls = "inline-flex h-10 items-center gap-2 rounded px-2 text-sm text-bone-100 hover:bg-graphite-800";

function LinkBody({ label }: { label: string }) {
  return (
    <>
      <User className="size-5" strokeWidth={1.5} aria-hidden />
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </>
  );
}

/** Shown in the static shell before the session is known. */
export async function AccountLinkFallback() {
  const t = await getTranslations("Header");
  return (
    <Link href="/account" className={cls}>
      <LinkBody label={t("login")} />
    </Link>
  );
}

/** Reads the session (cookies) – render inside <Suspense>. */
export async function AccountLink() {
  const [t, user] = await Promise.all([getTranslations("Header"), getCurrentUser()]);
  if (!user) {
    return (
      <Link href="/account/login" className={cls}>
        <LinkBody label={t("login")} />
      </Link>
    );
  }
  return (
    <>
      <Link href="/account" className={cls}>
        <LinkBody label={t("myAccount")} />
      </Link>
      <CartSync />
    </>
  );
}
