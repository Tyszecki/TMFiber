"use client";

import { useAdminT } from "./use-admin-t";
import { Check, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { locales } from "@/i18n/routing";
import type { ActionState } from "@/lib/admin/actions/orders";
import { addProductDocumentAction, addProductImageAction, savePricesAction, saveSpecsAndGpsrAction, saveStockAction } from "@/lib/admin/actions/products";
import { DEFAULT_ALLOWED_COUNTRIES } from "@/lib/countries";
import { currencyForCountry } from "@/lib/pricing/money";
import { suggestedFactor, suggestedPrice } from "@/lib/pricing/price-levels";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { inputCls, textareaCls } from "./action-form";

type PriceRow = { key: number; currency: "PLN" | "EUR"; country: string; min_qty: string; unit_net: string; compare_at_net: string };

function Result({ state }: { state: ActionState }) {
  const t = useAdminT("common");
  const tErr = useTranslations("Admin.errors" as never) as unknown as { (k: string): string; has: (k: string) => boolean };
  if (state.status === "ok") return <span className="text-sm text-success-text">{t("saved")}</span>;
  if (state.status === "error") {
    const m = state.message;
    return <span className="text-sm text-danger-text">{t("error")}: {m && tErr.has(m) ? tErr(m) : m}</span>;
  }
  return null;
}

/** Countries a price can be set for (default shipping list), sorted by Polish name, Poland first. */
function useCountryOptions() {
  return useMemo(() => {
    const names = new Intl.DisplayNames(["pl"], { type: "region" });
    return [...DEFAULT_ALLOWED_COUNTRIES]
      .map((code) => {
        const f = suggestedFactor(code);
        const pct = f == null ? null : Math.round((f - 1) * 100);
        return { code, name: names.of(code) ?? code, hint: pct == null || code === "PL" ? "" : ` (${pct > 0 ? "+" : ""}${pct}%)` };
      })
      .sort((a, b) => (a.code === "PL" ? -1 : b.code === "PL" ? 1 : a.name.localeCompare(b.name, "pl")));
  }, []);
}

/** Suggested price for a country row: base price of the same currency and tier, scaled by the country's price level. */
function suggestionFor(rows: PriceRow[], row: PriceRow): string | null {
  if (!row.country) return null;
  const base = rows.find((x) => !x.country && x.currency === row.currency && x.min_qty === row.min_qty);
  const baseMinor = base ? Math.round(Number(base.unit_net.replace(",", ".")) * 100) : NaN;
  const minor = suggestedPrice(baseMinor, row.country);
  return minor == null ? null : (minor / 100).toFixed(2);
}

export function PriceEditor({ productId, initial }: { productId: string; initial: Omit<PriceRow, "key">[] }) {
  const t = useAdminT("products");
  const countries = useCountryOptions();
  const [rows, setRows] = useState<PriceRow[]>(initial.map((r, i) => ({ ...r, key: i })));
  const [state, action, pending] = useActionState(savePricesAction, { status: "idle" } as ActionState);
  const update = (key: number, patch: Partial<PriceRow>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const setCountry = (key: number, country: string) =>
    update(key, country ? { country, currency: currencyForCountry(country) } : { country });
  const addRow = (country: string) =>
    setRows([...rows, { key: Date.now(), country, currency: country ? currencyForCountry(country) : "PLN", min_qty: "1", unit_net: "", compare_at_net: "" }]);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="product_id" value={productId} />
      {rows.map((r) => (
        <input key={`h${r.key}`} type="hidden" name="row" value={JSON.stringify(r)} />
      ))}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="text-left text-bone-300">
              <th className="font-normal">{t("country")}</th>
              <th className="w-24 font-normal">{t("currency")}</th>
              <th className="w-24 font-normal">{t("minQty")}</th>
              <th className="font-normal">{t("unitNet")}</th>
              <th className="font-normal">{t("compareAt")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="py-1 pr-2 align-top">
                  <select aria-label={t("country")} value={r.country} onChange={(e) => setCountry(r.key, e.target.value)} className={inputCls}>
                    <option value="">{t("allCountries")}</option>
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>{c.name}{c.hint}</option>
                    ))}
                  </select>
                </td>
                <td className="py-1 pr-2 align-top">
                  <select
                    aria-label={t("currency")}
                    value={r.currency}
                    disabled={!!r.country}
                    onChange={(e) => update(r.key, { currency: e.target.value as "PLN" | "EUR" })}
                    className={`${inputCls} disabled:opacity-60`}
                  >
                    <option>PLN</option>
                    <option>EUR</option>
                  </select>
                </td>
                <td className="py-1 pr-2 align-top"><input aria-label={t("minQty")} type="number" min={1} value={r.min_qty} onChange={(e) => update(r.key, { min_qty: e.target.value })} className={inputCls} /></td>
                <td className="py-1 pr-2 align-top">
                  <input aria-label={t("unitNet")} inputMode="decimal" value={r.unit_net} onChange={(e) => update(r.key, { unit_net: e.target.value })} className={inputCls} />
                  {(() => {
                    const hint = suggestionFor(rows, r);
                    return hint ? (
                      <button type="button" onClick={() => update(r.key, { unit_net: hint })} className="mt-1 text-xs text-bone-300 underline-offset-4 hover:underline">
                        ({t("suggested", { price: hint })})
                      </button>
                    ) : null;
                  })()}
                </td>
                <td className="py-1 pr-2 align-top"><input aria-label={t("compareAt")} inputMode="decimal" value={r.compare_at_net} onChange={(e) => update(r.key, { compare_at_net: e.target.value })} className={inputCls} /></td>
                <td className="py-1 align-top">
                  <button type="button" aria-label={t("removeRow")} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="p-2 text-bone-300 hover:text-danger-text">
                    <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-bone-300">{t("pricesHint")}</p>
      <p className="text-xs text-bone-300">{t("countryPricesHint")}</p>
      <p className="text-xs text-bone-300">{t("suggestedHint")}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost" size="sm" onClick={() => addRow("")}>
          <Plus strokeWidth={1.5} aria-hidden /> {t("addTier")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => addRow("UA")}>
          <Plus strokeWidth={1.5} aria-hidden /> {t("addCountryPrice")}
        </Button>
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>{t("savePrices")}</Button>
        <Result state={state} />
      </div>
    </form>
  );
}

/** Stock quantity and "accept orders beyond stock" for one product, saved from the product list. */
export function StockQuickForm({ id, stockQty, allowPreorder }: { id: string; stockQty: number; allowPreorder: boolean }) {
  const t = useAdminT("products");
  const [state, action, pending] = useActionState(saveStockAction, { status: "idle" } as ActionState);
  return (
    <form action={action} className="flex flex-wrap items-center justify-end gap-2">
      <input type="hidden" name="id" value={id} />
      <input
        name="stock_qty"
        type="number"
        min={0}
        step={1}
        defaultValue={stockQty}
        aria-label={t("stock")}
        className="h-8 w-20 rounded border border-graphite-700 bg-graphite-950 px-2 text-right font-mono text-sm text-bone-100 focus-visible:border-sand-400"
      />
      <label className="flex items-center gap-1 text-xs text-bone-300">
        <input type="checkbox" name="allow_preorder" defaultChecked={allowPreorder} className="accent-sand-400" />
        {t("preorderShort")}
      </label>
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>{t("saveStock")}</Button>
      <span role="status" className="w-4">
        {state.status === "ok" ? <Check className="size-4 text-success-text" strokeWidth={1.5} aria-label={t("savedShort")} /> : null}
        {state.status === "error" ? <span className="text-xs text-danger-text">{t("stockError")}</span> : null}
      </span>
    </form>
  );
}

type Spec = { key: number; label: Record<string, string>; value: string };
type Person = { name?: string; address?: string; contact?: string } | null;

export function SpecsGpsrEditor({
  productId,
  specs,
  gpsr,
}: {
  productId: string;
  specs: { label: Record<string, string>; value: string }[];
  gpsr: { manufacturer?: Person; eu_responsible?: Person; model_id?: string | null; warnings?: Record<string, string> | null };
}) {
  const t = useAdminT("products");
  const [rows, setRows] = useState<Spec[]>(specs.map((s, i) => ({ ...s, key: i })));
  const [state, action, pending] = useActionState(saveSpecsAndGpsrAction, { status: "idle" } as ActionState);
  const person = (prefix: string, p: Person, title: string) => (
    <fieldset className="space-y-2">
      <legend className="tech-label mb-1">{title}</legend>
      <input name={`${prefix}_name`} defaultValue={p?.name ?? ""} placeholder={t("gpsrName")} className={inputCls} />
      <input name={`${prefix}_address`} defaultValue={p?.address ?? ""} placeholder={t("gpsrAddress")} className={inputCls} />
      <input name={`${prefix}_contact`} defaultValue={p?.contact ?? ""} placeholder={t("gpsrContact")} className={inputCls} />
    </fieldset>
  );
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="product_id" value={productId} />
      {rows.map((r) => (
        <input key={`h${r.key}`} type="hidden" name="spec" value={JSON.stringify({ label: r.label, value: r.value })} />
      ))}
      <div>
        <h3 className="mb-2 text-base">{t("specs")}</h3>
        <p className="mb-3 text-xs text-bone-300">{t("specsHint")}</p>
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.key} className="grid gap-2 rounded border border-graphite-700 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <input aria-label={t("labelPl")} placeholder={t("labelPl")} value={r.label.pl ?? ""} onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, label: { ...x.label, pl: e.target.value } } : x)))} className={inputCls} />
              <input aria-label={t("labelEn")} placeholder={t("labelEn")} value={r.label.en ?? ""} onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, label: { ...x.label, en: e.target.value } } : x)))} className={inputCls} />
              <input aria-label={t("value")} placeholder={t("value")} value={r.value} onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, value: e.target.value } : x)))} className={inputCls} />
              <button type="button" aria-label={t("removeRow")} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="p-2 text-bone-300 hover:text-danger-text">
                <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
              </button>
              <details className="sm:col-span-4">
                <summary className="cursor-pointer text-xs text-bone-300">{t("otherLanguages")}</summary>
                <div className="mt-2 grid gap-2 sm:grid-cols-4">
                  {locales.filter((l) => l !== "pl" && l !== "en").map((l) => (
                    <input key={l} aria-label={`${t("label")} ${l}`} placeholder={`${t("label")} (${l})`} value={r.label[l] ?? ""} onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, label: { ...x.label, [l]: e.target.value } } : x)))} className={inputCls} />
                  ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setRows([...rows, { key: Date.now(), label: {}, value: "" }])}>
          <Plus strokeWidth={1.5} aria-hidden /> {t("addSpec")}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {person("manufacturer", gpsr.manufacturer ?? null, t("manufacturer"))}
        {person("eu", gpsr.eu_responsible ?? null, t("euResponsible"))}
      </div>
      <input name="model_id" defaultValue={gpsr.model_id ?? ""} placeholder={t("modelId")} aria-label={t("modelId")} className={inputCls} />
      <details>
        <summary className="cursor-pointer text-sm">{t("warnings")}</summary>
        <div className="mt-3 grid gap-3">
          {locales.map((l) => (
            <label key={l} className="text-sm">
              <span className="mb-1 block uppercase text-bone-300">{l}</span>
              <textarea name={`warning_${l}`} rows={2} defaultValue={gpsr.warnings?.[l] ?? ""} className={textareaCls} />
            </label>
          ))}
        </div>
      </details>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>{t("saveSpecs")}</Button>
        <Result state={state} />
      </div>
    </form>
  );
}

const safeName = (name: string) => name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/-+/g, "-").slice(-80);

export function FileUploader({ productId, kind }: { productId: string; kind: "image" | "document" }) {
  const t = useAdminT("products");
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function upload(form: FormData) {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return;
    setMessage(null);
    start(async () => {
      const bucket = kind === "image" ? "product-images" : "product-documents";
      const path = `${productId}/${Date.now()}-${safeName(file.name)}`;
      const { error } = await createSupabaseBrowserClient().storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
      if (error) {
        setMessage(`${t("uploadError")}: ${error.message}`);
        return;
      }
      const res =
        kind === "image"
          ? await addProductImageAction(productId, path, { pl: String(form.get("alt_pl") ?? ""), en: String(form.get("alt_en") ?? "") })
          : await addProductDocumentAction(productId, path, String(form.get("doc_kind")), String(form.get("doc_locale") ?? ""));
      setMessage(res.status === "ok" ? t("uploaded") : t("uploadError"));
    });
  }

  return (
    <form action={upload} className="grid gap-2 sm:grid-cols-2">
      <input type="file" name="file" required accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/avif" : "application/pdf"} className="text-sm sm:col-span-2" aria-label={t("file")} />
      {kind === "image" ? (
        <>
          <input name="alt_pl" placeholder={t("altPl")} aria-label={t("altPl")} className={inputCls} />
          <input name="alt_en" placeholder={t("altEn")} aria-label={t("altEn")} className={inputCls} />
        </>
      ) : (
        <>
          <select name="doc_kind" aria-label={t("docKind")} className={inputCls}>
            <option value="datasheet">{t("kind.datasheet")}</option>
            <option value="ce_declaration">{t("kind.ce_declaration")}</option>
            <option value="manual">{t("kind.manual")}</option>
          </select>
          <select name="doc_locale" aria-label={t("docLocale")} className={inputCls}>
            <option value="">{t("allLanguages")}</option>
            {locales.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </>
      )}
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>{t("upload")}</Button>
        {message ? <span role="status" className="text-sm">{message}</span> : null}
      </div>
    </form>
  );
}
