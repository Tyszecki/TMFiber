"use client";

import { useAdminT } from "./use-admin-t";
import { Plus, Trash2 } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { locales } from "@/i18n/routing";
import type { ActionState } from "@/lib/admin/actions/orders";
import { addProductDocumentAction, addProductImageAction, savePricesAction, saveSpecsAndGpsrAction } from "@/lib/admin/actions/products";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { inputCls, textareaCls } from "./action-form";

type PriceRow = { key: number; currency: "PLN" | "EUR"; min_qty: string; unit_net: string; compare_at_net: string };

function Result({ state }: { state: ActionState }) {
  const t = useAdminT("common");
  if (state.status === "ok") return <span className="text-sm text-success-text">{t("saved")}</span>;
  if (state.status === "error") return <span className="text-sm text-danger-text">{t("error")}: {state.message}</span>;
  return null;
}

export function PriceEditor({ productId, initial }: { productId: string; initial: Omit<PriceRow, "key">[] }) {
  const t = useAdminT("products");
  const [rows, setRows] = useState<PriceRow[]>(initial.map((r, i) => ({ ...r, key: i })));
  const [state, action, pending] = useActionState(savePricesAction, { status: "idle" } as ActionState);
  const update = (key: number, patch: Partial<PriceRow>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="product_id" value={productId} />
      {rows.map((r) => (
        <input key={`h${r.key}`} type="hidden" name="row" value={JSON.stringify(r)} />
      ))}
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-bone-300">
            <th className="font-normal">{t("currency")}</th>
            <th className="font-normal">{t("minQty")}</th>
            <th className="font-normal">{t("unitNet")}</th>
            <th className="font-normal">{t("compareAt")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="pr-2 py-1">
                <select aria-label={t("currency")} value={r.currency} onChange={(e) => update(r.key, { currency: e.target.value as "PLN" | "EUR" })} className={inputCls}>
                  <option>PLN</option>
                  <option>EUR</option>
                </select>
              </td>
              <td className="pr-2 py-1"><input aria-label={t("minQty")} type="number" min={1} value={r.min_qty} onChange={(e) => update(r.key, { min_qty: e.target.value })} className={inputCls} /></td>
              <td className="pr-2 py-1"><input aria-label={t("unitNet")} inputMode="decimal" value={r.unit_net} onChange={(e) => update(r.key, { unit_net: e.target.value })} className={inputCls} /></td>
              <td className="pr-2 py-1"><input aria-label={t("compareAt")} inputMode="decimal" value={r.compare_at_net} onChange={(e) => update(r.key, { compare_at_net: e.target.value })} className={inputCls} /></td>
              <td className="py-1">
                <button type="button" aria-label={t("removeRow")} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="p-2 text-bone-300 hover:text-danger-text">
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-bone-300">{t("pricesHint")}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost" size="sm" onClick={() => setRows([...rows, { key: Date.now(), currency: "PLN", min_qty: "1", unit_net: "", compare_at_net: "" }])}>
          <Plus strokeWidth={1.5} aria-hidden /> {t("addTier")}
        </Button>
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>{t("savePrices")}</Button>
        <Result state={state} />
      </div>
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
