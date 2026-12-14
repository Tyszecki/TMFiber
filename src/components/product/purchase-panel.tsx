"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { useBuyerType } from "@/lib/buyer-type";
import type { ProductType } from "@/lib/catalog/types";
import { track } from "@/components/analytics/tracker";
import { addToCart } from "@/lib/cart/cart-store";
import { getAvailability, type LeadTimeDays } from "@/lib/lead-time";
import { grossFromNet, toMajor, type Currency } from "@/lib/pricing/money";
import { pickTier, type PriceTier } from "@/lib/pricing/tiers";
import { AvailabilityLine } from "./availability-line";
import { StockCount } from "./stock-count";
import { BuyerTypeToggle } from "./buyer-type-toggle";
import { PriceDisplay } from "./price-display";
import { TierTable } from "./tier-table";

type Props = {
  productId: string;
  sku: string;
  /** Sales switch: off → "Request a quote" (wholesale form) instead of cart / buy now. */
  salesEnabled: boolean;
  tiers: PriceTier[];
  currency: Currency;
  vatRate: number;
  lowest30d: number | null;
  stockQty: number;
  productType: ProductType;
  allowPreorder: boolean;
  leadTimeOverride: LeadTimeDays | null;
  defaultLeadTime: LeadTimeDays;
};

const MAX_QTY = 9999;

export function PurchasePanel(props: Props) {
  const t = useTranslations("Product");
  const tPrice = useTranslations("Price");
  const format = useFormatter();
  const router = useRouter();
  const business = useBuyerType() === "business";
  const qtyId = useId();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const tier = pickTier(props.tiers, qty);
  const availability = getAvailability(props, qty, props.defaultLeadTime);
  const canBuy = tier !== null && availability.kind !== "unavailable";
  const lineTotal = tier
    ? qty *
      (business ? tier.unitNet : grossFromNet(tier.unitNet, props.vatRate))
    : 0;

  function updateQty(next: number) {
    setAdded(false);
    setQty(
      Math.min(
        MAX_QTY,
        Math.max(1, Number.isFinite(next) ? Math.floor(next) : 1),
      ),
    );
  }

  return (
    <div className="space-y-6">
      {/* No prices (hidden in settings) → the gross/net switch has nothing to change. */}
      {props.tiers.length ? <BuyerTypeToggle /> : null}

      <PriceDisplay
        tiers={props.tiers}
        currency={props.currency}
        vatRate={props.vatRate}
        qty={qty}
        lowest30d={props.lowest30d}
        size="lg"
      />

      <TierTable
        tiers={props.tiers}
        currency={props.currency}
        vatRate={props.vatRate}
        qty={qty}
      />

      <div className="space-y-2">
        <AvailabilityLine {...props} qty={qty} />
        <StockCount stockQty={props.stockQty} type={props.productType} />
      </div>

      <div>
        <label htmlFor={qtyId} className="mb-1.5 block text-sm font-medium">
          {t("quantity")}
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex h-11 items-stretch rounded border border-graphite-700 bg-graphite-950">
            <button
              type="button"
              onClick={() => updateQty(qty - 1)}
              disabled={qty <= 1}
              aria-label={t("decrease")}
              className="px-3 text-bone-100 hover:bg-graphite-800 disabled:opacity-40"
            >
              <Minus className="size-4" strokeWidth={1.5} aria-hidden />
            </button>
            <input
              id={qtyId}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_QTY}
              value={qty}
              onChange={(e) => updateQty(Number(e.target.value))}
              className="w-16 [appearance:textfield] bg-transparent text-center font-mono text-bone-100 font-tabular [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => updateQty(qty + 1)}
              disabled={qty >= MAX_QTY}
              aria-label={t("increase")}
              className="px-3 text-bone-100 hover:bg-graphite-800 disabled:opacity-40"
            >
              <Plus className="size-4" strokeWidth={1.5} aria-hidden />
            </button>
          </div>
          {tier && qty > 1 ? (
            <span className="font-mono text-sm text-bone-300 font-tabular">
              {tPrice("total", {
                price: format.number(toMajor(lineTotal), {
                  style: "currency",
                  currency: props.currency,
                }),
              })}
            </span>
          ) : null}
        </div>
      </div>

      {!props.salesEnabled ? (
        <div className="space-y-3">
          <Button size="lg" asChild>
            <Link
              href={{
                pathname: "/wholesale",
                query: { product: props.sku, qty: String(qty) },
              }}
              onClick={() => track("quote_click")}
            >
              {t("askForQuote")}
            </Link>
          </Button>
          <p className="text-sm text-bone-300">{t("salesSoon")}</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              disabled={!canBuy}
              onClick={() => {
                addToCart(props.productId, qty);
                setAdded(true);
                track("add_to_cart");
              }}
            >
              {t("addToCart")}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              disabled={!canBuy}
              onClick={() => {
                track("buy_now");
                router.push({
                  pathname: "/checkout",
                  query: { product: props.productId, qty: String(qty) },
                });
              }}
            >
              {t("buyNow")}
            </Button>
          </div>

          <p
            role="status"
            aria-live="polite"
            className="min-h-6 text-sm text-success-text"
          >
            {added ? (
              <>
                {t("addedToCart")}{" "}
                <Link
                  href="/cart"
                  className="text-sand-400 underline underline-offset-4 hover:text-sand-300"
                >
                  {t("goToCart")}
                </Link>
              </>
            ) : null}
          </p>
        </>
      )}
    </div>
  );
}
