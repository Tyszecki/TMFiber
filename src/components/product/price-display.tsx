"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useBuyerType } from "@/lib/buyer-type";
import { grossFromNet, toMajor, type Currency } from "@/lib/pricing/money";
import { baseTier, pickTier, type PriceTier } from "@/lib/pricing/tiers";
import { cn } from "@/lib/utils";

type Props = {
  tiers: PriceTier[];
  currency: Currency;
  vatRate: number;
  /** Quantity used to choose the tier; omit on listings to show a "from" price. */
  qty?: number;
  lowest30d?: number | null;
  size?: "sm" | "lg";
  className?: string;
};

/** Price in the buyer's view: gross incl. VAT for consumers, net + VAT for businesses. */
export function PriceDisplay({ tiers, currency, vatRate, qty, lowest30d, size = "sm", className }: Props) {
  const t = useTranslations("Price");
  const format = useFormatter();
  const business = useBuyerType() === "business";

  const tier = qty ? pickTier(tiers, qty) : baseTier(tiers);
  if (!tier) return <p className={cn("text-bone-300", className)}>{t("onRequest")}</p>;

  const show = (net: number) => (business ? net : grossFromNet(net, vatRate));
  const money = (minor: number) => format.number(toMajor(minor), { style: "currency", currency });
  const amount = money(show(tier.unitNet));
  const discounted = tier.compareAtNet != null && tier.compareAtNet > tier.unitNet;
  const isFrom = !qty && tiers.length > 1;

  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className={cn("font-mono text-bone-100 font-tabular", size === "lg" ? "text-3xl font-medium" : "text-xl")}
        >
          {isFrom ? t("from", { price: amount }) : amount}
        </span>
        {discounted ? (
          <span className="font-mono text-sm text-bone-300 line-through font-tabular">
            <span className="sr-only">{t("previousPrice", { price: money(show(tier.compareAtNet!)) })}</span>
            <span aria-hidden>{money(show(tier.compareAtNet!))}</span>
          </span>
        ) : null}
      </p>
      <p className="text-xs text-bone-300">
        {business ? t("plusVat", { rate: format.number(vatRate) }) : t("inclVat", { rate: format.number(vatRate) })}
      </p>
      {discounted && lowest30d != null ? (
        <p className="mt-1 text-xs text-bone-300">{t("lowest30d", { price: money(show(lowest30d)) })}</p>
      ) : null}
    </div>
  );
}
