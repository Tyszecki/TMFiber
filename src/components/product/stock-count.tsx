import { useTranslations } from "next-intl";
import type { ProductType } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

/**
 * Number of units in stock, always shown (also with 0 and when sales are off).
 * Spools are counted as spools, everything else in pieces.
 */
export function StockCount({ stockQty, type, className }: { stockQty: number; type: ProductType; className?: string }) {
  const t = useTranslations("Availability");
  const count = Math.max(0, Math.floor(stockQty));
  return (
    <p className={cn("font-mono text-sm text-bone-300 font-tabular", className)}>
      {type === "spool" ? t("stockSpools", { count }) : t("stockUnits", { count })}
    </p>
  );
}
