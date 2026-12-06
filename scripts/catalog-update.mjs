// Catalogue update requested by the owner on 2026-12-07 (idempotent – safe to run again, also on production):
//  - spool prices (gross PLN given by the owner for 10/15/30 km, other lengths interpolated linearly),
//    EUR derived at a fixed rate, no quantity discounts (all tiers above 1 piece removed for every product),
//  - spool photos from zdjecia_produktow/,
//  - new product "Spool Case by TMFiber" (3D-printed case, any colour, 65 zł gross for every size).
// Usage: node --env-file=.env.local scripts/catalog-update.mjs
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Brak NEXT_PUBLIC_SUPABASE_URL lub SUPABASE_SERVICE_ROLE_KEY w .env.local");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const PHOTOS = "zdjecia_produktow";
const BUCKET = "product-images";

/** Gross consumer prices in PLN. 10/15/30 km from the owner; 20/25/35/40/50 km continue the 15→30 km step
 *  (160 zł per 5 km), 5 km continues the 10→15 km step (116 zł per 5 km). */
const SPOOL_GROSS_PLN = { 5: 1040, 10: 1620, 15: 2200, 20: 3000, 25: 3800, 30: 4600, 35: 5400, 40: 6200, 50: 7800 };
const CASE_GROSS_PLN = 65;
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

async function setPrices(productId, sku, grossPln) {
  const { net, gross } = netForGross(Math.round(grossPln * 100));
  const eur = eurNet(net);
  await check(db.from("product_prices").delete().eq("product_id", productId).gt("min_qty", 1), `${sku}: remove tiers`);
  await check(
    db.from("product_prices").upsert(
      [
        { product_id: productId, currency: "PLN", min_qty: 1, unit_net: net, compare_at_net: null },
        { product_id: productId, currency: "EUR", min_qty: 1, unit_net: eur, compare_at_net: null },
      ],
      { onConflict: "product_id,currency,min_qty" },
    ),
    `${sku}: prices`,
  );
  const exact = gross === Math.round(grossPln * 100) ? "" : `  (dokładnie ${grossPln} zł nie da się uzyskać z ceny netto)`;
  console.log(`${sku.padEnd(8)} ${(gross / 100).toFixed(2)} zł brutto = ${(net / 100).toFixed(2)} zł netto | ${(eur / 100).toFixed(2)} € netto${exact}`);
}

async function setImages(productId, sku, files) {
  const rows = [];
  for (const [i, f] of files.entries()) {
    const body = await readFile(join(PHOTOS, f.file));
    const path = `${sku}/${f.file}`;
    await check(
      db.storage.from(BUCKET).upload(path, body, { contentType: f.file.endsWith(".png") ? "image/png" : "image/jpeg", upsert: true }),
      `${sku}: upload ${f.file}`,
    );
    rows.push({ product_id: productId, storage_path: path, alt: f.alt, position: i });
  }
  await check(db.from("product_images").delete().eq("product_id", productId), `${sku}: old images`);
  await check(db.from("product_images").insert(rows), `${sku}: images`);
}

// ---------------------------------------------------------------- spools
const spools = await check(db.from("products").select("id, sku, length_km, sort_order").eq("type", "spool"), "spools");
console.log("== Szpule");
for (const s of spools.sort((a, b) => a.length_km - b.length_km)) {
  const gross = SPOOL_GROSS_PLN[s.length_km];
  if (!gross) {
    console.log(`${s.sku}: brak ceny dla ${s.length_km} km – pominięto`);
    continue;
  }
  await setPrices(s.id, s.sku, gross);
  await setImages(s.id, s.sku, [
    { file: `${s.length_km}km_TMFiber.png`, alt: { pl: `Szpula światłowodowa ${s.length_km} km TMFiber`, en: `TMFiber ${s.length_km} km fibre-optic spool` } },
  ]);
}

// ---------------------------------------------------------------- no quantity discounts anywhere
const others = await check(db.from("products").select("id, sku").neq("type", "spool"), "other products");
for (const p of others) await check(db.from("product_prices").delete().eq("product_id", p.id).gt("min_qty", 1), `${p.sku}: remove tiers`);
console.log(`== Usunięto rabaty ilościowe także w ${others.length} pozostałych produktach`);

// ---------------------------------------------------------------- Spool Case by TMFiber
const CASE_SKU = "CASE-3D";
const lastSpool = Math.max(...spools.map((s) => s.sort_order));
let caseProduct = (await check(db.from("products").select("id").eq("sku", CASE_SKU), "case lookup"))[0];
const caseFields = { type: "accessory", status: "active", stock_qty: 0, allow_preorder: true, sort_order: lastSpool + 1 };
if (caseProduct) await check(db.from("products").update(caseFields).eq("id", caseProduct.id), "case update");
else caseProduct = (await check(db.from("products").insert({ sku: CASE_SKU, ...caseFields }).select("id"), "case insert"))[0];

const NAME = "Spool Case by TMFiber";
const SLUG = "spool-case-tmfiber";
const T = {
  pl: {
    short: "Obudowa szpuli drukowana w 3D – w dowolnym kolorze, jedna cena niezależnie od wielkości.",
    body: [
      "**Spool Case by TMFiber** to obudowa szpuli światłowodowej drukowana w technologii 3D.",
      "- Zdecydowanie wzmacnia odporność szpuli na uszkodzenia.\n- Drukowana w dowolnym kolorze: barwy maskujące mogą zapewnić zwiększony kamuflaż, a jaskrawe kolory – przeciwnie – dobrą widoczność szpuli.\n- Obudowę dobieramy do wielkości szpuli. Cena jest taka sama dla każdej wielkości.",
      "Na zdjęciach: przykładowa obudowa, komplet obudów dla różnych długości szpul oraz przykłady kolorów.",
      "Kolor i długość szpuli, do której ma pasować obudowa, prosimy podać w zapytaniu o ofertę.",
    ],
  },
  en: {
    short: "3D-printed spool case – any colour, one price for every size.",
    body: [
      "**Spool Case by TMFiber** is a 3D-printed case for fibre-optic spools.",
      "- Significantly increases the spool's resistance to damage.\n- Printed in any colour: camouflage colours can provide increased concealment, while bright colours do the opposite and keep the spool clearly visible.\n- The case is matched to the size of the spool. The price is the same for every size.",
      "Photos: an example case, a set of cases for different spool lengths and examples of colours.",
      "Please state the colour and the spool length the case should fit in your quote request.",
    ],
  },
  uk: {
    short: "Корпус для котушки, надрукований на 3D-принтері, – будь-якого кольору, одна ціна незалежно від розміру.",
    body: [
      "**Spool Case by TMFiber** – корпус для оптоволоконної котушки, виготовлений методом 3D-друку.",
      "- Суттєво підвищує стійкість котушки до пошкоджень.\n- Друкується в будь-якому кольорі: маскувальні кольори можуть забезпечити кращий камуфляж, а яскраві – навпаки, добру помітність котушки.\n- Корпус підбираємо під розмір котушки. Ціна однакова для будь-якого розміру.",
      "На фото: приклад корпусу, комплект корпусів для котушок різної довжини та приклади кольорів.",
      "Колір і довжину котушки, до якої має підійти корпус, просимо вказати в запиті пропозиції.",
    ],
  },
  de: {
    short: "3D-gedrucktes Spulengehäuse – in jeder Farbe, ein Preis für jede Größe.",
    body: [
      "**Spool Case by TMFiber** ist ein 3D-gedrucktes Gehäuse für Glasfaserspulen.",
      "- Erhöht die Widerstandsfähigkeit der Spule gegen Beschädigungen deutlich.\n- In jeder Farbe gedruckt: Tarnfarben können für eine bessere Tarnung sorgen, leuchtende Farben dagegen für gute Sichtbarkeit der Spule.\n- Das Gehäuse wird passend zur Spulengröße gefertigt. Der Preis ist für jede Größe gleich.",
      "Auf den Fotos: ein Beispielgehäuse, ein Satz Gehäuse für verschiedene Spulenlängen und Farbbeispiele.",
      "Bitte geben Sie Farbe und Spulenlänge, zu der das Gehäuse passen soll, in Ihrer Angebotsanfrage an.",
    ],
  },
  fr: {
    short: "Boîtier de bobine imprimé en 3D – dans la couleur de votre choix, un prix unique quelle que soit la taille.",
    body: [
      "**Spool Case by TMFiber** est un boîtier imprimé en 3D pour bobines de fibre optique.",
      "- Renforce nettement la résistance de la bobine aux dommages.\n- Imprimé dans n’importe quelle couleur : les teintes de camouflage peuvent offrir une meilleure dissimulation, les couleurs vives au contraire une bonne visibilité de la bobine.\n- Le boîtier est adapté à la taille de la bobine. Le prix est identique pour toutes les tailles.",
      "Sur les photos : un exemple de boîtier, un ensemble de boîtiers pour différentes longueurs de bobine et des exemples de couleurs.",
      "Merci d’indiquer la couleur et la longueur de bobine concernée dans votre demande de devis.",
    ],
  },
  it: {
    short: "Custodia per bobina stampata in 3D – in qualsiasi colore, un unico prezzo per ogni misura.",
    body: [
      "**Spool Case by TMFiber** è una custodia stampata in 3D per bobine in fibra ottica.",
      "- Aumenta nettamente la resistenza della bobina ai danni.\n- Stampata in qualsiasi colore: i colori mimetici possono offrire un mimetismo maggiore, i colori vivaci al contrario una buona visibilità della bobina.\n- La custodia viene adattata alla misura della bobina. Il prezzo è lo stesso per ogni misura.",
      "Nelle foto: una custodia di esempio, un set di custodie per bobine di diverse lunghezze ed esempi di colori.",
      "Indicate il colore e la lunghezza della bobina a cui deve adattarsi la custodia nella richiesta di offerta.",
    ],
  },
  sv: {
    short: "3D-printat spolhölje – i valfri färg, samma pris oavsett storlek.",
    body: [
      "**Spool Case by TMFiber** är ett 3D-printat hölje för fiberoptiska spolar.",
      "- Ökar spolens motståndskraft mot skador avsevärt.\n- Printas i valfri färg: kamouflagefärger kan ge bättre kamouflage, medan klara färger tvärtom gör spolen väl synlig.\n- Höljet anpassas efter spolens storlek. Priset är detsamma för alla storlekar.",
      "På bilderna: ett exempelhölje, en uppsättning höljen för olika spollängder och färgexempel.",
      "Ange färg och den spollängd höljet ska passa i din offertförfrågan.",
    ],
  },
  da: {
    short: "3D-printet spolehus – i valgfri farve, samme pris uanset størrelse.",
    body: [
      "**Spool Case by TMFiber** er et 3D-printet hus til fiberoptiske spoler.",
      "- Øger spolens modstandsdygtighed over for skader markant.\n- Printes i valgfri farve: camouflagefarver kan give bedre camouflage, mens klare farver omvendt gør spolen let at se.\n- Huset tilpasses spolens størrelse. Prisen er den samme for alle størrelser.",
      "På billederne: et eksempel på et hus, et sæt huse til forskellige spolelængder og farveeksempler.",
      "Angiv venligst farve og den spolelængde, huset skal passe til, i din tilbudsforespørgsel.",
    ],
  },
  nb: {
    short: "3D-printet spolehus – i valgfri farge, samme pris uansett størrelse.",
    body: [
      "**Spool Case by TMFiber** er et 3D-printet hus for fiberoptiske spoler.",
      "- Øker spolens motstandsdyktighet mot skader betydelig.\n- Printes i valgfri farge: kamuflasjefarger kan gi bedre kamuflasje, mens klare farger tvert imot gjør spolen godt synlig.\n- Huset tilpasses spolens størrelse. Prisen er den samme for alle størrelser.",
      "På bildene: et eksempelhus, et sett hus for ulike spolelengder og fargeeksempler.",
      "Oppgi farge og hvilken spolelengde huset skal passe til, i tilbudsforespørselen.",
    ],
  },
  fi: {
    short: "3D-tulostettu kelan kotelo – mikä tahansa väri, sama hinta koosta riippumatta.",
    body: [
      "**Spool Case by TMFiber** on 3D-tulostettu kotelo valokuitukeloille.",
      "- Parantaa selvästi kelan kestävyyttä vaurioita vastaan.\n- Tulostetaan missä tahansa värissä: maastovärit voivat parantaa naamiointia, kirkkaat värit päinvastoin tekevät kelasta hyvin näkyvän.\n- Kotelo sovitetaan kelan kokoon. Hinta on sama kaikille ko'oille.",
      "Kuvissa: esimerkkikotelo, kotelosarja eripituisille keloille ja väriesimerkkejä.",
      "Ilmoita tarjouspyynnössä väri ja kelan pituus, johon kotelon tulee sopia.",
    ],
  },
};
await check(
  db.from("product_translations").upsert(
    Object.entries(T).map(([locale, v]) => ({
      product_id: caseProduct.id,
      locale,
      name: NAME,
      slug: SLUG,
      short_description: v.short,
      description_md: v.body.join("\n\n"),
    })),
    { onConflict: "product_id,locale" },
  ),
  "case translations",
);
console.log("== Spool Case by TMFiber");
await setPrices(caseProduct.id, CASE_SKU, CASE_GROSS_PLN);
await setImages(caseProduct.id, CASE_SKU, [
  { file: "Examle_3DPrint_TMFiber.jpg", alt: { pl: "Spool Case by TMFiber – przykładowa obudowa w kolorze oliwkowym", en: "Spool Case by TMFiber – example case in olive green" } },
  { file: "SetColor_3DPrint_TMFiber.jpg", alt: { pl: "Obudowy Spool Case w różnych kolorach", en: "Spool Case cases in various colours" } },
  { file: "Set_3DPrint_TMFiber.jpg", alt: { pl: "Komplet obudów Spool Case dla szpul różnej długości", en: "Set of Spool Case cases for spools of different lengths" } },
]);
console.log("Gotowe.");
