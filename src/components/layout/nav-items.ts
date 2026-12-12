import type { AppPathname } from "@/i18n/routing";

/** Main navigation entries (labels live in the "Nav" message namespace). */
export const MAIN_NAV = [
  { href: "/shop", labelKey: "shop" },
  { href: "/wholesale", labelKey: "business" },
  { href: "/shipping-and-payment", labelKey: "shipping" },
  { href: "/about", labelKey: "about" },
  { href: "/contact", labelKey: "contact" },
] as const satisfies ReadonlyArray<{ href: AppPathname; labelKey: string }>;
