import { connection } from "next/server";
import { getFormatter } from "next-intl/server";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { ActionForm, inputCls } from "@/components/admin/action-form";
import { StockQuickForm } from "@/components/admin/product-editors";
import { Link } from "@/i18n/navigation";
import { createProductAction } from "@/lib/admin/actions/products";
import { adminT } from "@/lib/admin/i18n";
import { toMajor } from "@/lib/pricing/money";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";

export default async function AdminProducts() {
  await connection(); // admin data is read at request time only (never during the build)
  const [t, format, { data: products }] = await Promise.all([
    adminT(),
    getFormatter(),
    createAdminClient()
      .from("products")
      .select("id, sku, type, status, stock_qty, allow_preorder, sort_order, product_translations(locale, name), product_prices(currency, country, min_qty, unit_net)")
      .order("sort_order"),
  ]);
  return (
    <>
      <AdminPageTitle title={t("products.title")} />
      <Card title={t("products.new")} className="mb-6">
        <ActionForm action={createProductAction} submitLabel={t("products.create")} className="flex flex-wrap items-end gap-3">
          <label className="w-40 text-sm">
            <span className="mb-1 block text-bone-300">SKU</span>
            <input name="sku" required pattern="[A-Za-z0-9][A-Za-z0-9\-]{1,31}" placeholder="SP-25K" className={inputCls} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-bone-300">{t("products.type")}</span>
            <select name="type" className={inputCls}>
              {Constants.public.Enums.product_type.map((ty) => <option key={ty} value={ty}>{t(`productType.${ty}`)}</option>)}
            </select>
          </label>
          <label className="min-w-64 flex-1 text-sm">
            <span className="mb-1 block text-bone-300">{t("products.namePl")}</span>
            <input name="name" required maxLength={200} className={inputCls} />
          </label>
        </ActionForm>
        <p className="mt-3 text-xs text-bone-300">{t("products.newHint")}</p>
      </Card>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[64rem] text-sm">
          <thead>
            <tr className="border-b border-graphite-700 text-left text-bone-300">
              <th className="py-2 font-normal">SKU</th><th className="py-2 font-normal">{t("products.name")}</th><th className="py-2 font-normal">{t("products.type")}</th>
              <th className="py-2 font-normal">{t("products.status")}</th><th className="py-2 font-normal">{t("products.availability")}</th><th className="py-2 text-right font-normal">{t("products.stock")}</th><th className="py-2 text-right font-normal">{t("products.price")}</th>
            </tr>
          </thead>
          <tbody>
            {(products ?? []).map((p) => {
              const name = p.product_translations.find((tr) => tr.locale === "pl")?.name ?? "—";
              const base = p.product_prices.filter((x) => x.currency === "PLN" && x.country == null).sort((a, b) => a.min_qty - b.min_qty)[0];
              const countryPrices = new Set(p.product_prices.filter((x) => x.country != null).map((x) => x.country)).size;
              const availability = p.stock_qty > 0 ? "in_stock" : p.allow_preorder ? "preorder" : "unavailable";
              return (
                <tr key={p.id} className="border-b border-graphite-700 hover:bg-graphite-800">
                  <td className="py-2 font-mono"><Link href={{ pathname: "/admin/products/[id]", params: { id: p.id } }} className="underline underline-offset-4">{p.sku}</Link></td>
                  <td className="py-2">{name}</td>
                  <td className="py-2">{t(`productType.${p.type}`)}</td>
                  <td className="py-2">{t(`productStatus.${p.status}`)}</td>
                  <td className="py-2">{t(`products.availabilityState.${availability}`)}</td>
                  <td className="py-2"><StockQuickForm id={p.id} stockQty={p.stock_qty} allowPreorder={p.allow_preorder} /></td>
                  <td className="py-2 text-right font-mono">
                    {base ? format.number(toMajor(base.unit_net), { style: "currency", currency: "PLN" }) : "—"}
                    {countryPrices ? <span className="block text-xs text-bone-300">{t("products.countryPricesCount", { count: countryPrices })}</span> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
