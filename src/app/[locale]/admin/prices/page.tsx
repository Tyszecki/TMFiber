import { connection } from "next/server";
import { ActionForm, inputCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { MarginEditor } from "@/components/admin/margin-editor";
import { Link } from "@/i18n/navigation";
import { fetchNbpRatesAction, saveExchangeRatesAction } from "@/lib/admin/actions/margins";
import { adminT } from "@/lib/admin/i18n";
import { basePrice, loadMarginData } from "@/lib/admin/margins.server";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminPrices() {
  await connection(); // admin data is read at request time only (never during the build)
  const [t, { rates, costs }, { data: products }] = await Promise.all([
    adminT(),
    loadMarginData(),
    createAdminClient()
      .from("products")
      .select("id, sku, status, sort_order, product_translations(locale, name), product_prices(currency, country, min_qty, unit_net)")
      .order("sort_order"),
  ]);
  const rate = (v: number | null) => (v == null ? "" : String(v).replace(".", ","));
  return (
    <>
      <AdminPageTitle title={t("margins.title")} />
      <p className="mb-6 max-w-prose text-sm text-bone-300">{t("margins.intro")}</p>

      <Card title={t("margins.ratesTitle")} className="mb-6">
        <div className="flex flex-wrap items-end gap-6">
          <ActionForm action={saveExchangeRatesAction} submitLabel={t("margins.ratesSave")} className="flex flex-wrap items-end gap-3">
            <label className="w-48 text-sm">
              <span className="mb-1 block text-bone-300">{t("margins.usdPln")}</span>
              <input name="usd_pln" inputMode="decimal" required defaultValue={rate(rates.USD_PLN)} className={`${inputCls} font-mono`} />
            </label>
            <label className="w-48 text-sm">
              <span className="mb-1 block text-bone-300">{t("margins.eurPln")}</span>
              <input name="eur_pln" inputMode="decimal" required defaultValue={rate(rates.EUR_PLN)} className={`${inputCls} font-mono`} />
            </label>
          </ActionForm>
          <ActionForm action={fetchNbpRatesAction} submitLabel={t("margins.ratesNbp")} />
        </div>
        <p className="mt-3 text-xs text-bone-300">
          {rates.USD_PLN && rates.date
            ? t("margins.ratesInfo", { date: rates.date, source: rates.source === "manual" ? t("margins.ratesSourceManual") : (rates.source ?? "—") })
            : t("margins.ratesMissing")}
        </p>
      </Card>

      <div className="space-y-4">
        {(products ?? []).map((p) => {
          const name = p.product_translations.find((tr) => tr.locale === "pl")?.name ?? p.sku;
          const cost = costs.get(p.id);
          return (
            <Card key={p.id}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg">
                  <span className="mr-2 font-mono text-sm text-bone-300">{p.sku}</span>
                  {name}
                </h2>
                <Link href={{ pathname: "/admin/products/[id]", params: { id: p.id } }} className="text-sm underline underline-offset-4">
                  {t("margins.edit")}
                </Link>
              </div>
              <MarginEditor
                compact
                productId={p.id}
                purchaseUsd={cost?.purchase_usd ?? null}
                extraCostPln={cost?.extra_cost_pln ?? 0}
                salePln={basePrice(p.product_prices, "PLN")}
                saleEur={basePrice(p.product_prices, "EUR")}
                usdPln={rates.USD_PLN}
                eurPln={rates.EUR_PLN}
              />
            </Card>
          );
        })}
      </div>
    </>
  );
}
