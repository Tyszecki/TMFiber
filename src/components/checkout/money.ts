"use client";

import { useFormatter } from "next-intl";
import { toMajor } from "@/lib/pricing/money";

export function useMoney(currency: string) {
  const format = useFormatter();
  return (minor: number) => format.number(toMajor(minor), { style: "currency", currency });
}

export function useShortDate() {
  const format = useFormatter();
  return (iso: string) =>
    format.dateTime(new Date(`${iso}T12:00:00Z`), { day: "2-digit", month: "2-digit", timeZone: "UTC" });
}
