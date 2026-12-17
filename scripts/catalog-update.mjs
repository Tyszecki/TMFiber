// Catalogue update (idempotent – safe to run again, also on the production database):
//  - all spools from "Fiber Optic Spool SPECS.pdf" (1–90 km): specs, weight, dimensions, descriptions in 10 languages,
//    photos; prices from the owner (10/15/30 km) and the same steps for the other lengths; EUR derived;
//  - sky / ground modules: specs, weight, dimensions, descriptions and photos from the PDF (prices unchanged);
//  - "Spool Case by TMFiber" (3D-printed, any colour, 65 zł gross for every size, 150 g, Made in Poland);
//  - supplier answers (2026-12): HS code, storage conditions, OTDR report on request;
//  - no quantity discounts (price tiers above 1 piece removed for every product).
// Content lives in scripts/catalog-data.mjs; photos in zdjecia_produktow/ (PDF photos in zdjecia_produktow/z_pdf/).
// Usage: node --env-file=.env.local scripts/catalog-update.mjs
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { CASE, LOCALES, MODULES, SPOOL_GROSS_PLN, SPOOL_NAME, SPOOL_HS_CODE, SPOOL_TEXT, SPOOLS, spoolBody, spoolSpecs } from "./catalog-data.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Brak NEXT_PUBLIC_SUPABASE_URL lub SUPABASE_SERVICE_ROLE_KEY w .env.local");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const PHOTOS = "zdjecia_produktow";
const BUCKET = "product-images";
/** PLN per EUR used to derive EUR prices (same ratio as the previous test prices) – to be confirmed by the owner. */
const EUR_RATE = 4.26;

// Same rounding as src/lib/pricing/money.ts (VAT 23%, half-up per unit).
const vat = (net) => Math.floor((net * 2300 + 5000) / 10000);
/** Net price (grosze) whose gross equals the target; if impossible, the closest gross not above the target. */
function netForGross(grossMinor) {
  let best = null;
  for (let n = Math.floor(grossMinor / 1.23) - 3; n <= Math.ceil(grossMinor / 1.23) + 3; n++) {
    const g = n + vat(n);
    if (g === grossMinor) return { net: n, gross: g };
    if (g < grossMinor && (!best || g > best.gross)) best = { net: n, gross: g };
  }
  return best;
}
const eurNet = (plnNet) => Math.round(plnNet / EUR_RATE / 100) * 100; // whole euros

async function check(promise, what) {
  const { data, error } = await promise;
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

async function upsertProduct(sku, fields) {
  const existing = (await check(db.from("products").select("id").eq("sku", sku), `${sku}: lookup`))[0];
  if (existing) {
    await check(db.from("products").update(fields).eq("id", existing.id), `${sku}: update`);
    return existing.id;
  }
  return (await check(db.from("products").insert({ sku, ...fields }).select("id"), `${sku}: insert`))[0].id;
}

async function setPrices(productId, sku, grossPln) {
  const { net, gross } = netForGross(Math.round(grossPln * 100));
  const eur = eurNet(net);
  await check(
    db.from("product_prices").upsert(
      [
        { product_id: productId, currency: "PLN", min_qty: 1, unit_net: net, compare_at_net: null },
        { product_id: productId, currency: "EUR", min_qty: 1, unit_net: eur, compare_at_net: null },
      ],
      { onConflict: "product_id,currency,country,min_qty" },
    ),
    `${sku}: prices`,
  );
  const exact = gross === Math.round(grossPln * 100) ? "" : `  (dokładnie ${grossPln} zł nie da się uzyskać z ceny netto)`;
  console.log(`${sku.padEnd(8)} ${(gross / 100).toFixed(2).padStart(9)} zł brutto = ${(net / 100).toFixed(2)} zł netto | ${(eur / 100).toFixed(2)} € netto${exact}`);
}

async function setImages(productId, sku, files) {
  const rows = [];
  for (const [i, f] of files.entries()) {
    const body = await readFile(join(PHOTOS, f.file));
    const path = `${sku}/${f.file.replace(/^.*\//, "")}`;
    const contentType = f.file.endsWith(".png") ? "image/png" : "image/jpeg";
    await check(db.storage.from(BUCKET).upload(path, body, { contentType, upsert: true }), `${sku}: upload ${f.file}`);
    rows.push({ product_id: productId, storage_path: path, alt: f.alt, position: i });
  }
  await check(db.from("product_images").delete().eq("product_id", productId), `${sku}: old images`);
  await check(db.from("product_images").insert(rows), `${sku}: images`);
}

/** Upserts translations; existing names and slugs are kept so that product URLs do not change. */
async function setTranslations(productId, sku, rowFor) {
  const existing = await check(db.from("product_translations").select("locale").eq("product_id", productId), `${sku}: translations`);
  const have = new Set(existing.map((t) => t.locale));
  for (const locale of LOCALES) {
    const { name, slug, ...content } = rowFor(locale);
    if (have.has(locale)) {
      await check(db.from("product_translations").update(content).eq("product_id", productId).eq("locale", locale), `${sku}: ${locale}`);
    } else if (name && slug) {
      await check(db.from("product_translations").insert({ product_id: productId, locale, name, slug, ...content }), `${sku}: ${locale}`);
    } else {
      console.log(`${sku}: brak tłumaczenia ${locale} w bazie (nazwa nie jest w catalog-data) – pominięto`);
    }
  }
}

const skuFor = (km) => `SP-${String(km).padStart(2, "0")}K`;
const alt = (km) => ({ pl: `Szpula światłowodowa ${km} km TMFiber`, en: `TMFiber ${km} km fibre-optic spool` });
const DETAILS = [
  { file: "z_pdf/szpula_przod.jpg", alt: { pl: "Szpula – strona przyłączeniowa ze złączem", en: "Spool – connection end with connector" } },
  { file: "z_pdf/szpula_dysza.jpg", alt: { pl: "Szpula – zakrzywiona dysza wylotowa", en: "Spool – curved outlet nozzle" } },
  { file: "z_pdf/szpula_tyl.jpg", alt: { pl: "Szpula – strona tylna", en: "Spool – tail end" } },
];

// ---------------------------------------------------------------- spools
console.log("== Szpule");
for (const [kmKey, s] of Object.entries(SPOOLS)) {
  const km = Number(kmKey);
  const sku = skuFor(km);
  const id = await upsertProduct(sku, {
    type: "spool",
    status: "active",
    length_km: km,
    weight_kg: s.kg,
    dimensions_mm: { diameter: s.dia, height: s.h },
    specs: spoolSpecs(km),
    hs_code: SPOOL_HS_CODE,
    allow_preorder: true,
    sort_order: km, // lengths in ascending order
  });
  await setTranslations(id, sku, (locale) => {
    const [name, slug] = SPOOL_NAME[locale](km);
    const t = SPOOL_TEXT[locale](km);
    return { name, slug, short_description: t.short, description_md: spoolBody(locale, km), in_the_box: t.box };
  });
  await check(db.from("product_prices").delete().eq("product_id", id).gt("min_qty", 1), `${sku}: remove tiers`);
  await setPrices(id, sku, SPOOL_GROSS_PLN[km]);
  const ownerPhoto = `${km}km_TMFiber.png`;
  const pdfPhoto = { file: `z_pdf/szpula_${km}km.jpg`, alt: alt(km) };
  const images = existsSync(join(PHOTOS, ownerPhoto)) ? [{ file: ownerPhoto, alt: alt(km) }, pdfPhoto] : [pdfPhoto];
  await setImages(id, sku, km >= 40 ? [...images, ...DETAILS] : images);
}

// ---------------------------------------------------------------- modules (prices unchanged)
console.log("== Moduły (ceny bez zmian)");
for (const [sku, m] of Object.entries(MODULES)) {
  const existing = (await check(db.from("products").select("id").eq("sku", sku), `${sku}: lookup`))[0];
  if (!existing) {
    console.log(`${sku}: brak w bazie – pominięto`);
    continue;
  }
  await check(db.from("products").update({ weight_kg: m.kg, dimensions_mm: m.dims, specs: m.specs }).eq("id", existing.id), `${sku}: update`);
  await setTranslations(existing.id, sku, (locale) => ({ short_description: m.text[locale][0], description_md: m.text[locale][1] }));
  await setImages(existing.id, sku, m.images);
  console.log(`${sku}: parametry, opisy i zdjęcia zaktualizowane`);
}

// ---------------------------------------------------------------- Spool Case by TMFiber
console.log("== Spool Case by TMFiber");
const caseId = await upsertProduct(CASE.sku, {
  type: "accessory",
  status: "active",
  stock_qty: 0,
  allow_preorder: true,
  weight_kg: CASE.kg,
  specs: CASE.specs,
  sort_order: 95,
});
await setTranslations(caseId, CASE.sku, (locale) => ({
  name: CASE.name,
  slug: CASE.slug,
  short_description: CASE.text[locale].short,
  description_md: CASE.text[locale].body.join("\n\n"),
}));
await setPrices(caseId, CASE.sku, CASE.grossPln);
await setImages(caseId, CASE.sku, CASE.images);

// ---------------------------------------------------------------- no quantity discounts anywhere
const all = await check(db.from("products").select("id, sku"), "all products");
for (const p of all) await check(db.from("product_prices").delete().eq("product_id", p.id).gt("min_qty", 1), `${p.sku}: remove tiers`);
console.log(`== Bez rabatów ilościowych (${all.length} produktów)`);
console.log("Gotowe.");
