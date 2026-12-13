"use client";

import { useTranslations } from "next-intl";
import { ShoppingCart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useCartCount } from "@/lib/cart/cart-store";

export function CartButton() {
  const t = useTranslations("Header");
  const count = useCartCount();

  return (
    <Link
      href="/cart"
      data-cart-button=""
      className="relative inline-flex size-10 items-center justify-center rounded text-bone-100 hover:bg-graphite-800"
      aria-label={t("cartCount", { count })}
    >
      <ShoppingCart className="size-5" strokeWidth={1.5} aria-hidden />
      {count > 0 ? (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 min-w-5 rounded bg-sand-400 px-1 text-center font-mono text-xs leading-5 text-ink-900 font-tabular"
        >
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
