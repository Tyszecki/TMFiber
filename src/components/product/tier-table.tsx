"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useBuyerType } from "@/lib/buyer-type";
import { grossFromNet, toMajor, type Currency } from "@/lib/pricing/money";
import { pickTier, type PriceTier } from "@/lib/pricing/tiers";
import { cn } from "@/lib/utils";

/** Quantity price breaks. Hidden when the product has a single price. */
export function TierTable({
  tiers,
  currency,
  vatRate,
  qty,
}: {
  tiers: PriceTier[];
  currency: Currency;
  vatRate: number;
  qty: number;
}) {
  const t = useTranslations("Price");
  const format = useFormatter();
  const business = useBuyerType() === "business";
  if (tiers.length < 2) return null;

  const active = pickTier(tiers, qty);
  const base = tiers[0];

  return (
    <table className="w-full border-collapse text-sm">
      <caption className="tech-label pb-2 text-left">{t("tiersTitle")}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">{t("tiersQty")}</th>
          <th scope="col">{t("tiersUnit")}</th>
        </tr>
      </thead>
      <tbody>
        {tiers.map((tier) => {
          const isActive = active?.minQty === tier.minQty;
          const unit = business ? tier.unitNet : grossFromNet(tier.unitNet, vatRate);
          const saving = base.unitNet > 0 ? Math.round((1 - tier.unitNet / base.unitNet) * 100) : 0;
          return (
            <tr
              key={tier.minQty}
              className={cn("border-b border-graphite-700 last:border-b-0", isActive && "text-sand-300")}
            >
              <th scope="row" className="py-2 pr-4 text-left font-normal">
                {t("tiersFromQty", { qty: tier.minQty })}
              </th>
              <td className="py-2 text-right font-mono font-tabular">
                {format.number(toMajor(unit), { style: "currency", currency })}
              </td>
              <td className="w-28 py-2 pl-3 text-right text-xs text-bone-300">
                {isActive ? t("tiersActive") : saving > 0 ? t("tiersSaving", { percent: saving }) : null}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
