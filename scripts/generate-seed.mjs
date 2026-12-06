// Generates supabase/seed.sql (catalog skeleton, all products as drafts, no prices).
// Usage: node scripts/generate-seed.mjs
// Technical parameters are intentionally empty – they must come from the owner (docs/TODO-wlasciciel.md).
import { writeFileSync } from "node:fs";

const LENGTHS = [5, 10, 15, 20, 25, 30, 35, 40, 50];
const KIT_LENGTHS = [25, 30, 35];
const L = ["pl", "en", "uk", "de", "fr", "it", "sv", "da", "nb", "fi"];

const spool = {
  pl: { name: (n) => `Szpula światłowodowa ${n} km`, slug: (n) => `szpula-swiatlowodowa-${n}-km`, short: (n) => `Szpula ze światłowodem o długości ${n} km do przewodowej łączności z bezzałogowcem.` },
  en: { name: (n) => `Fibre-optic spool ${n} km`, slug: (n) => `fibre-optic-spool-${n}-km`, short: (n) => `Spool with ${n} km of optical fibre for a wired link to an unmanned vehicle.` },
  uk: { name: (n) => `Оптоволоконна котушка ${n} км`, slug: (n) => `optovolokonna-kotushka-${n}-km`, short: (n) => `Котушка з оптоволокном довжиною ${n} км для дротового зв'язку з безпілотником.` },
  de: { name: (n) => `Glasfaserspule ${n} km`, slug: (n) => `glasfaserspule-${n}-km`, short: (n) => `Spule mit ${n} km Glasfaser für die kabelgebundene Verbindung mit einem unbemannten Fahrzeug.` },
  fr: { name: (n) => `Bobine de fibre optique ${n} km`, slug: (n) => `bobine-fibre-optique-${n}-km`, short: (n) => `Bobine de ${n} km de fibre optique pour une liaison filaire avec un véhicule sans pilote.` },
  it: { name: (n) => `Bobina in fibra ottica ${n} km`, slug: (n) => `bobina-fibra-ottica-${n}-km`, short: (n) => `Bobina con ${n} km di fibra ottica per il collegamento cablato con un veicolo senza pilota.` },
  sv: { name: (n) => `Fiberoptisk spole ${n} km`, slug: (n) => `fiberoptisk-spole-${n}-km`, short: (n) => `Spole med ${n} km optisk fiber för trådbunden förbindelse med en obemannad farkost.` },
  da: { name: (n) => `Fiberoptisk spole ${n} km`, slug: (n) => `fiberoptisk-spole-${n}-km`, short: (n) => `Spole med ${n} km optisk fiber til kablet forbindelse med et ubemandet fartøj.` },
  nb: { name: (n) => `Fiberoptisk spole ${n} km`, slug: (n) => `fiberoptisk-spole-${n}-km`, short: (n) => `Spole med ${n} km optisk fiber for kablet forbindelse med et ubemannet fartøy.` },
  fi: { name: (n) => `Valokuitukela ${n} km`, slug: (n) => `valokuitukela-${n}-km`, short: (n) => `Kela, jossa on ${n} km valokuitua langalliseen yhteyteen miehittämättömän aluksen kanssa.` },
};

const sky = {
  pl: ["Moduł pokładowy sky", "modul-pokladowy-sky", "Moduł montowany na bezzałogowcu, łączący pokład z łączem światłowodowym."],
  en: ["Sky airborne module", "sky-airborne-module", "Module mounted on the unmanned vehicle that connects the on-board systems to the fibre-optic link."],
  uk: ["Бортовий модуль sky", "bortovyi-modul-sky", "Модуль, що встановлюється на безпілотник і з'єднує бортові системи з оптоволоконною лінією."],
  de: ["Bordmodul sky", "bordmodul-sky", "Am unbemannten Fahrzeug montiertes Modul, das die Bordsysteme mit der Glasfaserverbindung koppelt."],
  fr: ["Module embarqué sky", "module-embarque-sky", "Module monté sur le véhicule sans pilote, qui relie les systèmes de bord à la liaison par fibre optique."],
  it: ["Modulo di bordo sky", "modulo-di-bordo-sky", "Modulo installato sul veicolo senza pilota che collega i sistemi di bordo al collegamento in fibra ottica."],
  sv: ["Luftburen modul sky", "luftburen-modul-sky", "Modul som monteras på den obemannade farkosten och kopplar ombordsystemen till fiberlänken."],
  da: ["Luftbåren modul sky", "luftbaaren-modul-sky", "Modul monteret på det ubemandede fartøj, som forbinder systemerne om bord med fiberforbindelsen."],
  nb: ["Luftbåren modul sky", "luftbaaren-modul-sky", "Modul montert på det ubemannede fartøyet som kobler systemene om bord til fiberforbindelsen."],
  fi: ["Ilmamoduuli sky", "ilmamoduuli-sky", "Miehittämättömään alukseen asennettava moduuli, joka yhdistää aluksen järjestelmät valokuituyhteyteen."],
};

const ground = {
  pl: ["Moduł naziemny ground", "modul-naziemny-ground", "Moduł stacji naziemnej, łączący stanowisko operatora z łączem światłowodowym."],
  en: ["Ground station module", "ground-station-module", "Ground station module that connects the operator station to the fibre-optic link."],
  uk: ["Наземний модуль ground", "nazemnyi-modul-ground", "Модуль наземної станції, що з'єднує пункт оператора з оптоволоконною лінією."],
  de: ["Bodenmodul ground", "bodenmodul-ground", "Modul der Bodenstation, das den Bedienplatz mit der Glasfaserverbindung koppelt."],
  fr: ["Module sol ground", "module-sol-ground", "Module de station au sol qui relie le poste de l’opérateur à la liaison par fibre optique."],
  it: ["Modulo di terra ground", "modulo-di-terra-ground", "Modulo della stazione di terra che collega la postazione dell’operatore al collegamento in fibra ottica."],
  sv: ["Markmodul ground", "markmodul-ground", "Modul för markstationen som kopplar operatörsplatsen till fiberlänken."],
  da: ["Jordmodul ground", "jordmodul-ground", "Modul til jordstationen, som forbinder operatørpladsen med fiberforbindelsen."],
  nb: ["Bakkemodul ground", "bakkemodul-ground", "Modul for bakkestasjonen som kobler operatørplassen til fiberforbindelsen."],
  fi: ["Maamoduuli ground", "maamoduuli-ground", "Maa-aseman moduuli, joka yhdistää operaattorin työpisteen valokuituyhteyteen."],
};

const kit = {
  pl: { name: (n) => `Zestaw ${n} km: szpula, moduł sky i moduł ground`, slug: (n) => `zestaw-${n}-km`, short: (n) => `Komplet do łączności światłowodowej: szpula ${n} km, moduł pokładowy sky i moduł naziemny ground.` },
  en: { name: (n) => `Kit ${n} km: spool, sky module and ground module`, slug: (n) => `kit-${n}-km`, short: (n) => `Complete fibre-optic link set: ${n} km spool, sky airborne module and ground station module.` },
  uk: { name: (n) => `Комплект ${n} км: котушка, модуль sky і модуль ground`, slug: (n) => `komplekt-${n}-km`, short: (n) => `Комплект для оптоволоконного зв'язку: котушка ${n} км, бортовий модуль sky і наземний модуль ground.` },
  de: { name: (n) => `Set ${n} km: Spule, Sky-Modul und Ground-Modul`, slug: (n) => `set-${n}-km`, short: (n) => `Komplettset für die Glasfaserverbindung: Spule ${n} km, Bordmodul sky und Bodenmodul ground.` },
  fr: { name: (n) => `Kit ${n} km : bobine, module sky et module ground`, slug: (n) => `kit-${n}-km`, short: (n) => `Ensemble complet pour liaison par fibre optique : bobine de ${n} km, module embarqué sky et module sol ground.` },
  it: { name: (n) => `Kit ${n} km: bobina, modulo sky e modulo ground`, slug: (n) => `kit-${n}-km`, short: (n) => `Set completo per il collegamento in fibra ottica: bobina da ${n} km, modulo di bordo sky e modulo di terra ground.` },
  sv: { name: (n) => `Paket ${n} km: spole, sky-modul och ground-modul`, slug: (n) => `paket-${n}-km`, short: (n) => `Komplett paket för fiberlänk: spole ${n} km, luftburen modul sky och markmodul ground.` },
  da: { name: (n) => `Sæt ${n} km: spole, sky-modul og ground-modul`, slug: (n) => `saet-${n}-km`, short: (n) => `Komplet sæt til fiberforbindelse: spole på ${n} km, luftbåren modul sky og jordmodul ground.` },
  nb: { name: (n) => `Sett ${n} km: spole, sky-modul og ground-modul`, slug: (n) => `sett-${n}-km`, short: (n) => `Komplett sett for fiberforbindelse: spole på ${n} km, luftbåren modul sky og bakkemodul ground.` },
  fi: { name: (n) => `Sarja ${n} km: kela, sky-moduuli ja ground-moduuli`, slug: (n) => `sarja-${n}-km`, short: (n) => `Täydellinen valokuituyhteyssarja: ${n} km:n kela, ilmamoduuli sky ja maamoduuli ground.` },
};

const q = (s) => (s === null ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const pad = (n) => String(n).padStart(2, "0");

const products = [];
LENGTHS.forEach((n, i) =>
  products.push({ sku: `SP-${pad(n)}K`, type: "spool", length: n, sort: (i + 1) * 10, tr: (l) => [spool[l].name(n), spool[l].slug(n), spool[l].short(n)] }),
);
products.push({ sku: "MOD-SKY", type: "module", length: null, sort: 200, tr: (l) => sky[l] });
products.push({ sku: "MOD-GND", type: "module", length: null, sort: 210, tr: (l) => ground[l] });
KIT_LENGTHS.forEach((n, i) =>
  products.push({ sku: `KIT-${pad(n)}K`, type: "kit", length: n, sort: 300 + i * 10, tr: (l) => [kit[l].name(n), kit[l].slug(n), kit[l].short(n)] }),
);

let sql = `-- Catalog skeleton. GENERATED by scripts/generate-seed.mjs – edit the script, not this file.
-- All products are drafts without prices. Technical parameters are TODO (owner input required).
-- Idempotent: safe to run more than once.

`;
for (const p of products) {
  sql += `insert into public.products (sku, type, status, length_km, sort_order, allow_preorder)
values (${q(p.sku)}, '${p.type}', 'draft', ${p.length ?? "null"}, ${p.sort}, true)
on conflict (sku) do nothing;\n`;
  const rows = L.map((l) => {
    const [name, slug, short] = p.tr(l);
    return `  (${q(l)}, ${q(name)}, ${q(slug)}, ${q(short)})`;
  }).join(",\n");
  sql += `insert into public.product_translations (product_id, locale, name, slug, short_description)
select p.id, t.locale, t.name, t.slug, t.short_description
from public.products p, (values
${rows}
) as t(locale, name, slug, short_description)
where p.sku = ${q(p.sku)}
on conflict (product_id, locale) do nothing;\n\n`;
}
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
console.log(`Wrote ${products.length} products.`);
