import { connection } from "next/server";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ActionForm, inputCls, textareaCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { FileUploader, PriceEditor, SpecsGpsrEditor } from "@/components/admin/product-editors";
import { MarginEditor } from "@/components/admin/margin-editor";
import { basePrice, loadMarginData } from "@/lib/admin/margins.server";
import { Link } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { LOCALE_ENDONYMS } from "@/i18n/locale-names";
import { deleteProductFileAction, moveImageAction, saveProductBasicsAction, saveTranslationAction } from "@/lib/admin/actions/products";
import { adminT } from "@/lib/admin/i18n";
import { publicStorageUrl } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";

const major = (minor: number | null) => (minor == null ? "" : (minor / 100).toFixed(2));

function NumField({ name, label, value, step = "any" }: { name: string; label: string; value: number | string | null; step?: string }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-bone-300">{label}</span>
      <input name={name} type="number" step={step} defaultValue={value ?? ""} className={inputCls} />
    </label>
  );
}

export default async function AdminProduct({ params }: PageProps<"/[locale]/admin/products/[id]">) {
  await connection(); // admin data is read at request time only (never during the build)
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: p } = await createAdminClient()
    .from("products")
    .select("*, product_translations(*), product_images(*), product_documents(*), product_prices(*)")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();
  const [t, { rates, costs }] = await Promise.all([adminT(), loadMarginData()]);
  const cost = costs.get(p.id);
  const dims = (p.dimensions_mm ?? {}) as Record<string, number>;
  const plSlug = p.product_translations.find((tr) => tr.locale === "pl")?.slug;
  const images = [...p.product_images].sort((a, b) => a.position - b.position);

  return (
    <>
      <AdminPageTitle title={`${t("products.edit")} ${p.sku}`}>
        {plSlug && p.status === "active" ? (
          <Link href={{ pathname: "/product/[slug]", params: { slug: plSlug } }} target="_blank" className="text-sm underline underline-offset-4">{t("products.preview")}</Link>
        ) : null}
      </AdminPageTitle>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("products.basics")}>
          <ActionForm action={saveProductBasicsAction} hidden={{ id: p.id }} submitLabel={t("common.save")} variant="primary">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm"><span className="mb-1 block text-bone-300">{t("products.type")}</span>
                <select name="type" defaultValue={p.type} className={inputCls}>{Constants.public.Enums.product_type.map((ty) => <option key={ty} value={ty}>{t(`productType.${ty}`)}</option>)}</select>
              </label>
              <label className="text-sm"><span className="mb-1 block text-bone-300">{t("products.status")}</span>
                <select name="status" defaultValue={p.status} className={inputCls}>{Constants.public.Enums.product_status.map((st) => <option key={st} value={st}>{t(`productStatus.${st}`)}</option>)}</select>
              </label>
              <NumField name="length_km" label={t("products.lengthKm")} value={p.length_km} />
              <NumField name="weight_kg" label={t("products.weightKg")} value={p.weight_kg} />
              <NumField name="dim_diameter" label={t("products.dimDiameter")} value={dims.diameter ?? null} />
              <NumField name="dim_height" label={t("products.dimHeight")} value={dims.height ?? null} />
              <NumField name="dim_length" label={t("products.dimLength")} value={dims.length ?? null} />
              <NumField name="dim_width" label={t("products.dimWidth")} value={dims.width ?? null} />
              <NumField name="stock_qty" label={t("products.stock")} value={p.stock_qty} step="1" />
              <NumField name="sort_order" label={t("products.sortOrder")} value={p.sort_order} step="1" />
              <NumField name="lead_min" label={t("products.leadMin")} value={p.lead_time_override_min_days} step="1" />
              <NumField name="lead_max" label={t("products.leadMax")} value={p.lead_time_override_max_days} step="1" />
              <label className="text-sm"><span className="mb-1 block text-bone-300">{t("products.hsCode")}</span><input name="hs_code" defaultValue={p.hs_code ?? ""} className={inputCls} /></label>
              <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" name="allow_preorder" defaultChecked={p.allow_preorder} className="accent-sand-400" /> {t("products.allowPreorder")}</label>
            </div>
            <p className="text-xs text-bone-300">{t("products.leadHint")}</p>
            <p className="text-xs text-bone-300">{t("products.stockHint")}</p>
          </ActionForm>
        </Card>

        <Card title={t("products.prices")}>
          <div className="mb-6 border-b border-graphite-700 pb-6">
            <h3 className="tech-label mb-3">{t("margins.title")}</h3>
            <MarginEditor
              productId={p.id}
              purchaseUsd={cost?.purchase_usd ?? null}
              extraCostPln={cost?.extra_cost_pln ?? 0}
              salePln={basePrice(p.product_prices, "PLN")}
              saleEur={basePrice(p.product_prices, "EUR")}
              usdPln={rates.USD_PLN}
              eurPln={rates.EUR_PLN}
            />
            <p className="mt-3 text-xs text-bone-300">
              <Link href="/admin/prices" className="underline underline-offset-4">{t("margins.productPageHint")}</Link>
            </p>
          </div>
          <PriceEditor
            key={p.product_prices.map((r) => `${r.id}:${r.unit_net}`).join(",")}
            productId={p.id}
            initial={[...p.product_prices]
              .sort((a, b) => (a.country ?? "").localeCompare(b.country ?? "") || a.currency.localeCompare(b.currency) || a.min_qty - b.min_qty)
              .map((r) => ({
                currency: r.currency,
                country: r.country ?? "",
                min_qty: String(r.min_qty),
                unit_net: major(r.unit_net),
                compare_at_net: major(r.compare_at_net),
              }))}
          />
        </Card>
      </div>

      <Card title={t("products.translations")} className="mt-6">
        <div className="space-y-2">
          {locales.map((l) => {
            const tr = p.product_translations.find((x) => x.locale === l);
            return (
              <details key={l} className="rounded border border-graphite-700 p-3" open={l === "pl"}>
                <summary className="cursor-pointer text-sm">
                  {LOCALE_ENDONYMS[l]} {tr ? <span className="text-bone-300">– {tr.name}</span> : <span className="text-warning-text">– {t("products.missing")}</span>}
                </summary>
                <ActionForm action={saveTranslationAction} hidden={{ product_id: p.id, locale: l }} submitLabel={t("common.save")} className="mt-3 grid gap-3">
                  <input name="name" required defaultValue={tr?.name ?? ""} placeholder={t("products.name")} aria-label={t("products.name")} className={inputCls} />
                  <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={tr?.slug ?? ""} placeholder={t("products.slug")} aria-label={t("products.slug")} className={`${inputCls} font-mono`} />
                  <textarea name="short_description" rows={2} defaultValue={tr?.short_description ?? ""} placeholder={t("products.short")} aria-label={t("products.short")} className={textareaCls} />
                  <textarea name="description_md" rows={6} defaultValue={tr?.description_md ?? ""} placeholder={t("products.description")} aria-label={t("products.description")} className={textareaCls} />
                  <textarea name="in_the_box" rows={3} defaultValue={tr?.in_the_box ?? ""} placeholder={t("products.inTheBox")} aria-label={t("products.inTheBox")} className={textareaCls} />
                  <input name="seo_title" maxLength={70} defaultValue={tr?.seo_title ?? ""} placeholder={t("products.seoTitle")} aria-label={t("products.seoTitle")} className={inputCls} />
                  <input name="seo_description" maxLength={170} defaultValue={tr?.seo_description ?? ""} placeholder={t("products.seoDescription")} aria-label={t("products.seoDescription")} className={inputCls} />
                </ActionForm>
              </details>
            );
          })}
        </div>
      </Card>

      <Card title={t("products.specsGpsr")} className="mt-6">
        <SpecsGpsrEditor
          productId={p.id}
          specs={Array.isArray(p.specs) ? (p.specs as { label: Record<string, string>; value: string }[]) : []}
          gpsr={(p.gpsr ?? {}) as never}
        />
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title={t("products.images")}>
          <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((img, i) => (
              <li key={img.id} className="rounded border border-graphite-700 p-2">
                <div className="relative aspect-square bg-graphite-900">
                  <Image src={publicStorageUrl("product-images", img.storage_path)} alt={(img.alt as Record<string, string>)?.pl ?? ""} fill sizes="160px" className="object-contain" />
                </div>
                <div className="mt-2 flex justify-between text-xs">
                  {(["up", "down"] as const).map((dir) => (
                    <form key={dir} action={moveImageAction}>
                      <input type="hidden" name="product_id" value={p.id} /><input type="hidden" name="id" value={img.id} /><input type="hidden" name="dir" value={dir} />
                      <button type="submit" disabled={(dir === "up" && i === 0) || (dir === "down" && i === images.length - 1)} className="px-1 disabled:opacity-30" aria-label={t(`products.move.${dir}`)}>{dir === "up" ? "←" : "→"}</button>
                    </form>
                  ))}
                  <form action={deleteProductFileAction}>
                    <input type="hidden" name="product_id" value={p.id} /><input type="hidden" name="id" value={img.id} /><input type="hidden" name="table" value="product_images" />
                    <button type="submit" className="text-danger-text">{t("common.delete")}</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
          <FileUploader productId={p.id} kind="image" />
        </Card>
        <Card title={t("products.documents")}>
          <ul className="mb-4 space-y-2 text-sm">
            {p.product_documents.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3">
                <a href={publicStorageUrl("product-documents", d.storage_path)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  {t(`products.kind.${d.kind}`)} {d.locale ? `(${d.locale})` : ""}
                </a>
                <form action={deleteProductFileAction}>
                  <input type="hidden" name="product_id" value={p.id} /><input type="hidden" name="id" value={d.id} /><input type="hidden" name="table" value="product_documents" />
                  <button type="submit" className="text-danger-text">{t("common.delete")}</button>
                </form>
              </li>
            ))}
          </ul>
          <FileUploader productId={p.id} kind="document" />
        </Card>
      </div>
    </>
  );
}

export function generateStaticParams() {
  return [{ id: "00000000-0000-4000-8000-000000000000" }];
}
