"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { estimateShipWindow, getAvailability, type LeadTimeDays } from "@/lib/lead-time";

type Props = {
  stockQty: number;
  allowPreorder: boolean;
  leadTimeOverride: LeadTimeDays | null;
  defaultLeadTime: LeadTimeDays;
  qty: number;
};

const subscribeNoop = () => () => {};
// Stable snapshot of "now" for this page load (getSnapshot must return a cached value).
let pageLoadTime: number | null = null;
const getNow = () => (pageLoadTime ??= Date.now());

/** Availability badge and estimated dispatch. Exact dates are computed in the browser (page stays static). */
export function AvailabilityLine({ stockQty, allowPreorder, leadTimeOverride, defaultLeadTime, qty }: Props) {
  const t = useTranslations("Availability");
  const format = useFormatter();
  const now = useSyncExternalStore(subscribeNoop, getNow, () => null);
  const availability = getAvailability({ stockQty, allowPreorder, leadTimeOverride }, qty, defaultLeadTime);

  if (availability.kind === "in_stock") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone="in-stock">{t("inStock")}</Badge>
        <span className="text-sm text-bone-300">{t("inStockShipping")}</span>
      </div>
    );
  }

  if (availability.kind === "unavailable") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone="neutral">{t("unavailable")}</Badge>
        <span className="text-sm text-bone-300">{t("unavailableHint")}</span>
      </div>
    );
  }

  let text = t("preorderShippingDays", availability.leadTime);
  if (now !== null) {
    const window = estimateShipWindow(new Date(now), availability.leadTime);
    const fmt = (iso: string) =>
      format.dateTime(new Date(`${iso}T12:00:00Z`), { day: "2-digit", month: "2-digit", timeZone: "UTC" });
    text = t("preorderShipping", { from: fmt(window.from), to: fmt(window.to) });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge tone="preorder">{t("preorder")}</Badge>
      <span className="text-sm text-bone-300">{text}</span>
    </div>
  );
}
