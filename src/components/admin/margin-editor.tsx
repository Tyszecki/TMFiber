"use client";

import { useActionState, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/admin/actions/orders";
import { saveMarginAction } from "@/lib/admin/actions/margins";
import { grossFromNet } from "@/lib/pricing/money";
import { eurFromPln, marginOf, parseMajor, sliderRange, unitCostPln } from "@/lib/pricing/margin";
import { inputCls } from "./action-form";
import { useAdminT } from "./use-admin-t";

const VAT_PL = 23;
const fmt = (minor: number, currency: "PLN" | "EUR" | "USD" = "PLN") =>
  new Intl.NumberFormat("pl-PL", { style: "currency", currency }).format(minor / 100);
const major = (minor: number | null) => (minor == null ? "" : (minor / 100).toFixed(2).replace(/\.00$/, ""));

export type MarginEditorProps = {
  productId: string;
  /** Supplier price per unit in US cents. */
  purchaseUsd: number | null;
  /** Extra cost per unit in grosze. */
  extraCostPln: number;
  /** Current base net prices (1 piece, all countries). */
  salePln: number | null;
  saleEur: number | null;
  usdPln: number | null;
  eurPln: number | null;
  /** Shows the inputs in one compact row (prices page) instead of a stacked card (product page). */
  compact?: boolean;
};

/**
 * Purchase price (USD) → cost in PLN; sale price (PLN net) set by typing or with a slider;
 * the clean margin (net price − cost) is shown next to it.
 */
export function MarginEditor(props: MarginEditorProps) {
  const t = useAdminT("margins");
  const tErr = useTranslations("Admin.errors" as never) as unknown as { (k: string): string; has: (k: string) => boolean };
  const id = useId();
  const [purchase, setPurchase] = useState(major(props.purchaseUsd));
  const [extra, setExtra] = useState(major(props.extraCostPln || null));
  const [sale, setSale] = useState(major(props.salePln));
  const [setEur, setSetEur] = useState(true);
  // Fixed scale (0–10 000 zł), decided once – it must not change while the thumb is being dragged.
  const [range] = useState(() => sliderRange(props.salePln));
  const [state, action, pending] = useActionState(saveMarginAction, { status: "idle" } as ActionState);

  const purchaseMinor = parseMajor(purchase);
  const extraMinor = parseMajor(extra);
  const saleMinor = parseMajor(sale);
  const cost = unitCostPln(
    purchaseMinor != null && Number.isFinite(purchaseMinor) ? purchaseMinor : null,
    props.usdPln,
    extraMinor != null && Number.isFinite(extraMinor) ? extraMinor : 0,
  );
  const saleOk = saleMinor != null && Number.isFinite(saleMinor);
  const margin = cost != null && saleOk ? marginOf(saleMinor, cost) : null;
  const eur = saleOk ? eurFromPln(saleMinor, props.eurPln) : null;

  const pct = (v: number | null) => (v == null ? "—" : v.toFixed(1).replace(".", ","));

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="product_id" value={props.productId} />
      <input type="hidden" name="sale_eur" value={eur == null ? "" : major(eur)} />
      <div className={props.compact ? "grid gap-3 md:grid-cols-4" : "grid gap-3 sm:grid-cols-2"}>
        <label className="text-sm">
          <span className="mb-1 block text-bone-300">{t("purchase")}</span>
          <input name="purchase_usd" inputMode="decimal" value={purchase} onChange={(e) => setPurchase(e.target.value)} className={`${inputCls} font-mono`} />
          <span className="mt-1 block text-xs text-bone-300">{cost == null ? t("costMissing") : t("cost", { cost: fmt(cost) })}</span>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-bone-300">{t("extra")}</span>
          <input name="extra_cost_pln" inputMode="decimal" value={extra} onChange={(e) => setExtra(e.target.value)} className={`${inputCls} font-mono`} />
          <span className="mt-1 block text-xs text-bone-300">{t("extraHint")}</span>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-bone-300">{t("saleNet")}</span>
          <input name="sale_pln" inputMode="decimal" value={sale} onChange={(e) => setSale(e.target.value)} className={`${inputCls} font-mono`} />
          <span className="mt-1 block text-xs text-bone-300">{saleOk ? t("saleGross", { gross: fmt(grossFromNet(saleMinor, VAT_PL)) }) : " "}</span>
        </label>
        <div className="text-sm" role="status" aria-live="polite">
          <span className="mb-1 block text-bone-300">{t("margin")}</span>
          <p
            className={`flex h-11 items-center rounded border border-graphite-700 px-3 font-mono ${
              margin == null ? "text-bone-300" : margin.amount < 0 ? "text-danger-text" : "text-success-text"
            }`}
          >
            {margin == null ? t("marginNone") : t("marginValue", { amount: fmt(margin.amount) })}
          </p>
          <span className="mt-1 block text-xs text-bone-300">
            {margin ? t("marginPct", { pct: pct(margin.percentOfPrice), markup: pct(margin.markupPercent) }) : " "}
          </span>
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-slider`} className="mb-1 block text-sm text-bone-300">{t("slider")}</label>
        <input
          id={`${id}-slider`}
          type="range"
          min={range.min / 100}
          max={range.max / 100}
          step={1}
          value={saleOk ? Math.min(Math.max(Math.round(saleMinor / 100), range.min / 100), range.max / 100) : range.min / 100}
          onChange={(e) => setSale(e.target.value)}
          className="h-6 w-full cursor-pointer accent-sand-400"
        />
        <div className="flex justify-between font-mono text-xs text-bone-300">
          <span>{fmt(range.min)}</span>
          <span>{fmt(range.max / 2)}</span>
          <span>{fmt(range.max)}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="set_eur" checked={setEur} onChange={(e) => setSetEur(e.target.checked)} className="accent-sand-400" />
          {t("setEur")}
          <span className="font-mono">{eur == null ? "—" : fmt(eur, "EUR")}</span>
        </label>
        {props.saleEur != null ? <span className="text-xs text-bone-300">({t("eur")}: {fmt(props.saleEur, "EUR")})</span> : null}
        <Button type="submit" variant="secondary" size="sm" disabled={pending} className="ml-auto">{t("save")}</Button>
        {state.status === "ok" ? <span className="text-sm text-success-text">{t("saved")}</span> : null}
        {state.status === "error" ? (
          <span className="text-sm text-danger-text">{state.message && tErr.has(state.message) ? tErr(state.message) : state.message}</span>
        ) : null}
      </div>
    </form>
  );
}
