"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { assertAdmin, audit } from "@/lib/admin/guard.server";
import { CATALOG_CACHE_TAG } from "@/lib/catalog/queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/admin/slug";
import { validatePriceRows } from "@/lib/pricing/country-prices";
import { Constants } from "@/lib/supabase/database.types";
import type { ActionState } from "./orders";

const s = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
};
const optNum = (v: string) => (v === "" ? null : Number(v.replace(",", ".")));
const toMinor = (v: string) => Math.round(Number(v.replace(",", ".")) * 100);

function changed(productId: string): ActionState {
  updateTag(CATALOG_CACHE_TAG);
  revalidatePath(`/[locale]/admin/products/${productId}`, "page");
  return { status: "ok" };
}

/** New product (draft): SKU, type and the Polish name; the Polish slug is generated from the name. */
export async function createProductAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({
      sku: z.string().regex(/^[A-Z0-9][A-Z0-9-]{1,31}$/),
      type: z.enum(Constants.public.Enums.product_type),
      name: z.string().min(1).max(200),
    })
    .safeParse({ sku: s(form, "sku").toUpperCase(), type: s(form, "type"), name: s(form, "name") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.path[0] === "sku" ? "sku_invalid" : "invalid" };
  const { sku, type, name } = parsed.data;
  const slug = slugify(name);
  if (!slug) return { status: "error", message: "invalid" };
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("products").insert({ sku, type, status: "draft", allow_preorder: true }).select("id").single();
  if (error || !data) return { status: "error", message: error?.code === "23505" ? "sku_taken" : (error?.message ?? "invalid") };
  const { error: trError } = await supabase.from("product_translations").insert({ product_id: data.id, locale: "pl", name, slug });
  if (trError) {
    await supabase.from("products").delete().eq("id", data.id);
    return { status: "error", message: trError.code === "23505" ? "slug_taken" : trError.message };
  }
  await audit(admin.id, "product_created", "product", data.id, { sku, type });
  updateTag(CATALOG_CACHE_TAG);
  redirect({ href: { pathname: "/admin/products/[id]", params: { id: data.id } }, locale: "pl" });
  return { status: "ok" };
}

const basicSchema = z
  .object({
    id: z.uuid(),
    type: z.enum(Constants.public.Enums.product_type),
    status: z.enum(Constants.public.Enums.product_status),
    length_km: z.number().positive().nullable(),
    weight_kg: z.number().min(0).nullable(),
    stock_qty: z.number().int().min(0),
    allow_preorder: z.boolean(),
    lead_min: z.number().int().min(0).nullable(),
    lead_max: z.number().int().min(0).nullable(),
    hs_code: z.string().max(20),
    sort_order: z.number().int(),
    dimensions: z.record(z.string(), z.number().positive()),
  })
  .refine((v) => (v.lead_min === null) === (v.lead_max === null) && (v.lead_min ?? 0) <= (v.lead_max ?? 0));

export async function saveProductBasicsAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const dims: Record<string, number> = {};
  for (const k of ["diameter", "height", "length", "width"]) {
    const v = optNum(s(form, `dim_${k}`));
    if (v != null && Number.isFinite(v)) dims[k] = v;
  }
  const parsed = basicSchema.safeParse({
    id: s(form, "id"),
    type: s(form, "type"),
    status: s(form, "status"),
    length_km: optNum(s(form, "length_km")),
    weight_kg: optNum(s(form, "weight_kg")),
    stock_qty: Number(s(form, "stock_qty") || 0),
    allow_preorder: form.get("allow_preorder") === "on",
    lead_min: optNum(s(form, "lead_min")),
    lead_max: optNum(s(form, "lead_max")),
    hs_code: s(form, "hs_code"),
    sort_order: Number(s(form, "sort_order") || 0),
    dimensions: dims,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.path.join(".") || "invalid" };
  const d = parsed.data;
  const { error } = await createAdminClient()
    .from("products")
    .update({
      type: d.type,
      status: d.status,
      length_km: d.length_km,
      weight_kg: d.weight_kg,
      stock_qty: d.stock_qty,
      allow_preorder: d.allow_preorder,
      lead_time_override_min_days: d.lead_min,
      lead_time_override_max_days: d.lead_max,
      hs_code: d.hs_code || null,
      sort_order: d.sort_order,
      dimensions_mm: Object.keys(d.dimensions).length ? d.dimensions : null,
    })
    .eq("id", d.id);
  if (error) return { status: "error", message: error.message };
  await audit(admin.id, "product_updated", "product", d.id, { status: d.status, stock: d.stock_qty });
  return changed(d.id);
}

export async function saveTranslationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({
      product_id: z.uuid(),
      locale: z.enum(locales),
      name: z.string().min(1).max(200),
      slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120),
      short_description: z.string().max(500),
      description_md: z.string().max(20000),
      in_the_box: z.string().max(2000),
      seo_title: z.string().max(70),
      seo_description: z.string().max(170),
    })
    .safeParse(Object.fromEntries(["product_id", "locale", "name", "slug", "short_description", "description_md", "in_the_box", "seo_title", "seo_description"].map((k) => [k, s(form, k)])));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.path.join(".") || "invalid" };
  const d = parsed.data;
  const nullable = (v: string) => v || null;
  const { error } = await createAdminClient()
    .from("product_translations")
    .upsert(
      {
        product_id: d.product_id,
        locale: d.locale,
        name: d.name,
        slug: d.slug,
        short_description: nullable(d.short_description),
        description_md: nullable(d.description_md),
        in_the_box: nullable(d.in_the_box),
        seo_title: nullable(d.seo_title),
        seo_description: nullable(d.seo_description),
      },
      { onConflict: "product_id,locale" },
    );
  if (error) return { status: "error", message: error.code === "23505" ? "slug_taken" : error.message };
  await audit(admin.id, "product_translation_saved", "product", d.product_id, { locale: d.locale });
  return changed(d.product_id);
}

/**
 * Price tiers: upsert by (currency, country, min_qty) so unchanged prices keep their history; removed tiers are deleted.
 * country "" = base price for the currency, otherwise a price for one delivery country.
 */
export async function savePricesAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const productId = z.uuid().safeParse(s(form, "product_id"));
  if (!productId.success) return { status: "error", message: "invalid" };
  let raw: Record<string, unknown>[];
  try {
    raw = form.getAll("row").map((r) => JSON.parse(String(r)));
  } catch {
    return { status: "error", message: "invalid_prices" };
  }
  const rows = z
    .array(
      z.object({
        currency: z.enum(["PLN", "EUR"]),
        country: z.string().regex(/^[A-Z]{2}$/).nullable(),
        min_qty: z.number().int().min(1),
        unit_net: z.number().int().min(0),
        compare_at_net: z.number().int().min(0).nullable(),
      }),
    )
    .safeParse(
      raw
        .filter((r) => r.unit_net !== "")
        .map((r) => ({
          currency: r.currency,
          country: typeof r.country === "string" && r.country ? r.country.toUpperCase() : null,
          min_qty: Number(r.min_qty),
          unit_net: toMinor(String(r.unit_net)),
          compare_at_net: r.compare_at_net === "" || r.compare_at_net == null ? null : toMinor(String(r.compare_at_net)),
        })),
    );
  if (!rows.success) return { status: "error", message: "invalid_prices" };
  const problem = validatePriceRows(rows.data);
  if (problem) return { status: "error", message: problem };
  const keyOf = (r: { currency: string; country: string | null; min_qty: number }) => `${r.currency}:${r.country ?? ""}:${r.min_qty}`;
  const keys = new Set(rows.data.map(keyOf));

  const supabase = createAdminClient();
  const { data: existing } = await supabase.from("product_prices").select("id, currency, country, min_qty").eq("product_id", productId.data);
  const toDelete = (existing ?? []).filter((e) => !keys.has(keyOf(e))).map((e) => e.id);
  if (toDelete.length) await supabase.from("product_prices").delete().in("id", toDelete);
  if (rows.data.length) {
    const { error } = await supabase
      .from("product_prices")
      .upsert(rows.data.map((r) => ({ ...r, product_id: productId.data })), { onConflict: "product_id,currency,country,min_qty" });
    if (error) return { status: "error", message: error.message };
  }
  await audit(admin.id, "product_prices_saved", "product", productId.data, {
    tiers: rows.data.length,
    countries: [...new Set(rows.data.map((r) => r.country).filter(Boolean))],
  });
  return changed(productId.data);
}

/** Quick stock change from the product list: units in stock and whether orders beyond stock are accepted. */
export async function saveStockAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const parsed = z
    .object({ id: z.uuid(), stock_qty: z.number().int().min(0).max(1_000_000), allow_preorder: z.boolean() })
    .safeParse({ id: s(form, "id"), stock_qty: Number(s(form, "stock_qty") || "NaN"), allow_preorder: form.get("allow_preorder") === "on" });
  if (!parsed.success) return { status: "error", message: "invalid_stock" };
  const { id, ...values } = parsed.data;
  const { error } = await createAdminClient().from("products").update(values).eq("id", id);
  if (error) return { status: "error", message: error.message };
  await audit(admin.id, "product_stock_saved", "product", id, values);
  revalidatePath("/[locale]/admin/products", "page");
  return changed(id);
}

/** Specs: list of {label: {pl, en, ...}, value}. GPSR: manufacturer, EU responsible person, model id, warnings per locale. */
export async function saveSpecsAndGpsrAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await assertAdmin();
  const productId = z.uuid().safeParse(s(form, "product_id"));
  if (!productId.success) return { status: "error", message: "invalid" };
  const specs = form
    .getAll("spec")
    .map((r) => JSON.parse(String(r)) as { label: Record<string, string>; value: string })
    .filter((r) => r.value?.trim() && Object.values(r.label ?? {}).some((v) => v?.trim()))
    .map((r) => ({
      label: Object.fromEntries(Object.entries(r.label).filter(([l, v]) => (locales as readonly string[]).includes(l) && v.trim()).map(([l, v]) => [l, v.trim().slice(0, 120)])),
      value: r.value.trim().slice(0, 200),
    }));
  const person = (prefix: string) => {
    const name = s(form, `${prefix}_name`);
    return name ? { name, address: s(form, `${prefix}_address`), contact: s(form, `${prefix}_contact`) } : null;
  };
  const warnings = Object.fromEntries(locales.map((l) => [l, s(form, `warning_${l}`)]).filter(([, v]) => v));
  const gpsr = {
    manufacturer: person("manufacturer"),
    eu_responsible: person("eu"),
    model_id: s(form, "model_id") || null,
    warnings: Object.keys(warnings).length ? warnings : null,
  };
  const { error } = await createAdminClient().from("products").update({ specs, gpsr }).eq("id", productId.data);
  if (error) return { status: "error", message: error.message };
  await audit(admin.id, "product_specs_saved", "product", productId.data, { specs: specs.length });
  return changed(productId.data);
}

/** Registers a file already uploaded from the browser to Storage. */
export async function addProductImageAction(productId: string, storagePath: string, alt: Record<string, string>) {
  const admin = await assertAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(productId) || !storagePath.startsWith(`${productId}/`)) return { status: "error" as const };
  const supabase = createAdminClient();
  const { count } = await supabase.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", productId);
  await supabase.from("product_images").insert({ product_id: productId, storage_path: storagePath, alt, position: count ?? 0 });
  await audit(admin.id, "product_image_added", "product", productId, { storagePath });
  changed(productId);
  return { status: "ok" as const };
}

export async function addProductDocumentAction(productId: string, storagePath: string, kind: string, locale: string) {
  const admin = await assertAdmin();
  const parsed = z
    .object({ kind: z.enum(Constants.public.Enums.document_kind), locale: z.enum(locales).nullable() })
    .safeParse({ kind, locale: locale || null });
  if (!parsed.success || !storagePath.startsWith(`${productId}/`)) return { status: "error" as const };
  await createAdminClient().from("product_documents").insert({ product_id: productId, storage_path: storagePath, ...parsed.data });
  await audit(admin.id, "product_document_added", "product", productId, { storagePath, kind });
  changed(productId);
  return { status: "ok" as const };
}

export async function deleteProductFileAction(form: FormData) {
  const admin = await assertAdmin();
  const parsed = z
    .object({ product_id: z.uuid(), id: z.uuid(), table: z.enum(["product_images", "product_documents"]) })
    .safeParse({ product_id: s(form, "product_id"), id: s(form, "id"), table: s(form, "table") });
  if (!parsed.success) return;
  const supabase = createAdminClient();
  const { data } = await supabase.from(parsed.data.table).select("storage_path").eq("id", parsed.data.id).single();
  await supabase.from(parsed.data.table).delete().eq("id", parsed.data.id);
  if (data) {
    await supabase.storage
      .from(parsed.data.table === "product_images" ? "product-images" : "product-documents")
      .remove([data.storage_path]);
  }
  await audit(admin.id, "product_file_deleted", "product", parsed.data.product_id, parsed.data);
  changed(parsed.data.product_id);
}

export async function moveImageAction(form: FormData) {
  await assertAdmin();
  const parsed = z
    .object({ product_id: z.uuid(), id: z.uuid(), dir: z.enum(["up", "down"]) })
    .safeParse({ product_id: s(form, "product_id"), id: s(form, "id"), dir: s(form, "dir") });
  if (!parsed.success) return;
  const supabase = createAdminClient();
  const { data: images } = await supabase.from("product_images").select("id, position").eq("product_id", parsed.data.product_id).order("position");
  const list = images ?? [];
  const i = list.findIndex((im) => im.id === parsed.data.id);
  const j = parsed.data.dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((im, pos) => supabase.from("product_images").update({ position: pos }).eq("id", im.id)));
  changed(parsed.data.product_id);
}
