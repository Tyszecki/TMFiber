"use client";

import { useTranslations } from "next-intl";
import type { AdminMessages } from "@/lib/admin/i18n";

type Values = Record<string, string | number>;
type AdminNs = "common" | "products" | "margins";
type Keys<N extends AdminNs> = Leaves<AdminMessages["Admin"][N]>;
type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Translations of the admin panel (messages/admin/pl.json) in client components. */
export function useAdminT<N extends AdminNs>(namespace: N) {
  const t = useTranslations(`Admin.${namespace}` as never) as unknown as (key: string, values?: Values) => string;
  return (key: Keys<N>, values?: Values) => t(key, values);
}
