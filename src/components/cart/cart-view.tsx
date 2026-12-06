"use client";

import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { useBuyerType } from "@/lib/buyer-type";
import { setCartQty, useCart } from "@/lib/cart/cart-store";
import { getQuoteAction } from "@/lib/checkout/actions";
import type { QuoteView } from "@/lib/checkout/quote.server";
import { BuyerTypeToggle } from "@/components/product/buyer-type-toggle";
import { useMoney, useShortDate } from "@/components/checkout/money";

export function CartView() {
  const t = useTranslations("Cart");
  const locale = useLocale() as AppLocale;
  const lines = useCart();
  const business = useBuyerType() === "business";
  const [quote, setQuote] = useState<QuoteView | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    startTransition(async () => {
      const q = lines.length
        ? await getQuoteAction({ locale, lines: [...lines], customerType: business ? "business" : "consumer", country: null, vatIdValid: null })
        : null;
      if (!cancelled) {
        setQuote(q);
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lines, locale, business]);

  const money = useMoney(quote?.currency ?? "PLN");
  const shortDate = useShortDate();

  if (!lines.length && loaded) {
    return (
      <div className="rounded border border-graphite-700 bg-graphite-800 p-8 text-center">
        <p className="text-bone-300">{t("empty")}</p>
        <Button asChild className="mt-6">
          <Link href="/shop">{t("emptyCta")}</Link>
        </Button>
      </div>
    );
  }
  if (!quote) {
    return <div aria-busy="true" aria-label={t("loading")} className="h-64 rounded border border-graphite-700 bg-graphite-800" />;
  }

  const unavailable = quote.problems.filter((p) => "productId" in p && !quote.lines.some((l) => l.productId === p.productId));
  const show = (net: number, vat: number) => (business ? net : net + vat);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div>
        <BuyerTypeToggle className="mb-6" showHint={false} />
        <ul className="divide-y divide-graphite-700 border-y border-graphite-700">
          {quote.lines.map((line) => {
            const problem = quote.problems.find((p) => "productId" in p && p.productId === line.productId);
            return (
              <li key={line.productId} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <div>
                  <p className="font-medium">{line.name}</p>
                  <p className="tech-label">SKU {line.sku}</p>
                  <p className="mt-1 font-mono text-sm text-bone-300 font-tabular">
                    {t("unitPrice")}: {money(business ? line.unitNet : Math.round(line.lineGross / line.qty))}
                  </p>
                  {problem ? <p className="mt-1 text-sm text-danger-text">{t(`problem.${problem.code}` as "problem.out_of_stock")}</p> : null}
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex h-10 items-stretch rounded border border-graphite-700 bg-graphite-950">
                    <button type="button" className="px-2.5 hover:bg-graphite-800" aria-label={`${t("qty")} −`} onClick={() => setCartQty(line.productId, line.qty - 1)}>
                      <Minus className="size-4" strokeWidth={1.5} aria-hidden />
                    </button>
                    <span className="flex w-10 items-center justify-center font-mono font-tabular" aria-label={t("qty")}>
                      {line.qty}
                    </span>
                    <button type="button" className="px-2.5 hover:bg-graphite-800" aria-label={`${t("qty")} +`} onClick={() => setCartQty(line.productId, line.qty + 1)}>
                      <Plus className="size-4" strokeWidth={1.5} aria-hidden />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCartQty(line.productId, 0)}
                    aria-label={t("removeLabel", { name: line.name })}
                    className="inline-flex size-10 items-center justify-center rounded text-bone-300 hover:bg-graphite-800 hover:text-danger-text"
                  >
                    <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
                  </button>
                </div>
                <p className="text-right font-mono font-tabular">{money(show(line.lineNet, line.lineVat))}</p>
              </li>
            );
          })}
          {unavailable.map((p) =>
            "productId" in p ? (
              <li key={p.productId} className="flex items-center justify-between gap-4 py-4">
                <p className="text-sm text-danger-text">{t(`problem.${p.code}` as "problem.product_unavailable")}</p>
                <Button variant="ghost" size="sm" onClick={() => setCartQty(p.productId, 0)}>
                  {t("remove")}
                </Button>
              </li>
            ) : null,
          )}
        </ul>
        <Link href="/shop" className="mt-6 inline-block text-sand-400 underline underline-offset-4 hover:text-sand-300">
          {t("continue")}
        </Link>
      </div>

      <aside className="h-fit rounded border border-graphite-700 bg-graphite-800 p-5">
        <div className="flex items-baseline justify-between gap-4">
          <span>{t("subtotal")}</span>
          <span className="font-mono text-xl font-tabular">{money(show(quote.subtotalNet, quote.linesVat))}</span>
        </div>
        <p className="mt-2 text-xs text-bone-300">
          {business ? t("netPrices") : t("vatIncluded", { rate: quote.vat.rate })}
        </p>
        <p className="mt-1 text-xs text-bone-300">{t("shippingLater")}</p>
        {quote.shipWindow ? (
          <p className="mt-3 text-sm text-bone-100">
            {t("shipEstimate", { from: shortDate(quote.shipWindow.from), to: shortDate(quote.shipWindow.to) })}
          </p>
        ) : null}
        <Button asChild size="lg" className="mt-6 w-full" aria-disabled={quote.problems.length > 0}>
          <Link href="/checkout">{t("toCheckout")}</Link>
        </Button>
      </aside>
    </div>
  );
}
