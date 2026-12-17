// Catalogue content used by scripts/catalog-update.mjs.
// Technical data: "Fiber Optic Spool SPECS.pdf" (document FO-SPEC-2025-028, V1.0, 2025-11-27) supplied by the owner.
// Origin wording (owner, 2026-12-17): spools and modules "quality control and dispatch from Poland"
// (replaces "assembled in Poland" of 2026-12-07); Spool Case "Made in Poland" (printed in Poland).

export const LOCALES = ["pl", "en", "uk", "de", "fr", "it", "sv", "da", "nb", "fi", "zh"];
const dec = (locale, s) => (locale === "en" || locale === "zh" ? s : s.replace(/(\d)\.(\d)/g, "$1,$2"));
const perLocale = (fn) => Object.fromEntries(LOCALES.map((l) => [l, fn(l)]));

// ------------------------------------------------------------------ spools (PDF pages 2–31)
/** km → spool data from the PDF. Diameter × height of the housing in mm; weight of the complete spool in kg.
 *  `tol` (fibre diameter tolerance) is inconsistent in the PDF (±0.1 mm up to 20 km, ±0.01 mm above) and is not
 *  shown on the site until the supplier confirms it. */
export const SPOOLS = {
  1: { tol: "0.1", dia: 75, h: 205, kg: 0.25 },
  2: { tol: "0.1", dia: 75, h: 205, kg: 0.3 },
  3: { tol: "0.1", dia: 75, h: 205, kg: 0.45 }, // PDF says "0.45g" – obvious typo for 0.45 kg
  5: { tol: "0.1", dia: 121, h: 246, kg: 0.64 },
  10: { tol: "0.1", dia: 121, h: 246, kg: 1.1 },
  15: { tol: "0.1", dia: 121, h: 246, kg: 1.5 },
  20: { tol: "0.1", dia: 147, h: 276, kg: 2.06 },
  25: { tol: "0.01", dia: 147, h: 276, kg: 2.55 },
  30: { tol: "0.01", dia: 147, h: 276, kg: 2.85 },
  35: { tol: "0.01", dia: 147, h: 276, kg: 3.3 },
  40: { tol: "0.01", dia: 156, h: 362, kg: 3.8 },
  45: { tol: "0.01", dia: 156, h: 362, kg: 4.4 },
  50: { tol: "0.01", dia: 156, h: 362, kg: 4.85 },
  60: { tol: "0.01", dia: 156, h: 362, kg: 5.35 },
  90: { tol: "0.01", dia: 192, h: 368, kg: 8.5, noShellInfo: true }, // PDF: "drum size 368x192 mm", shell material not stated
};

/** Gross consumer prices in PLN. 10/15/30 km from the owner; the rest continue the same steps:
 *  below 10 km 116 zł per 5 km (23.20 zł/km), above 15 km 160 zł per 5 km (32 zł/km). */
export const SPOOL_GROSS_PLN = {
  1: 947, 2: 970, 3: 994, 5: 1040, 10: 1620, 15: 2200, 20: 3000, 25: 3800, 30: 4600,
  35: 5400, 40: 6200, 45: 7000, 50: 7800, 60: 9400, 90: 14200,
};

const SPOOL_LABELS = {
  fiberType: { pl: "Typ światłowodu", en: "Fibre type", uk: "Тип волокна", de: "Fasertyp", fr: "Type de fibre", it: "Tipo di fibra", sv: "Fibertyp", da: "Fibertype", nb: "Fibertype", fi: "Kuitutyyppi", zh: "光纤类型" },
  diameter: { pl: "Średnica włókna", en: "Fibre diameter", uk: "Діаметр волокна", de: "Faserdurchmesser", fr: "Diamètre de la fibre", it: "Diametro della fibra", sv: "Fiberdiameter", da: "Fiberdiameter", nb: "Fiberdiameter", fi: "Kuidun halkaisija", zh: "光纤直径" },
  att1310: { pl: "Tłumienność przy 1310 nm", en: "Attenuation at 1310 nm", uk: "Загасання на 1310 нм", de: "Dämpfung bei 1310 nm", fr: "Atténuation à 1310 nm", it: "Attenuazione a 1310 nm", sv: "Dämpning vid 1310 nm", da: "Dæmpning ved 1310 nm", nb: "Demping ved 1310 nm", fi: "Vaimennus 1310 nm:ssä", zh: "1310 nm 衰减" },
  att1550: { pl: "Tłumienność przy 1550 nm", en: "Attenuation at 1550 nm", uk: "Загасання на 1550 нм", de: "Dämpfung bei 1550 nm", fr: "Atténuation à 1550 nm", it: "Attenuazione a 1550 nm", sv: "Dämpning vid 1550 nm", da: "Dæmpning ved 1550 nm", nb: "Demping ved 1550 nm", fi: "Vaimennus 1550 nm:ssä", zh: "1550 nm 衰减" },
  insertion: { pl: "Tłumienność wtrąceniowa", en: "Insertion loss", uk: "Вносимі втрати", de: "Einfügedämpfung", fr: "Perte d’insertion", it: "Perdita di inserzione", sv: "Inkopplingsförlust", da: "Indskudstab", nb: "Innsettingstap", fi: "Lisäysvaimennus", zh: "插入损耗" },
  connectors: { pl: "Złącza optyczne", en: "Optical connectors", uk: "Оптичні роз’єми", de: "Optische Steckverbinder", fr: "Connecteurs optiques", it: "Connettori ottici", sv: "Optiska kontakter", da: "Optiske stik", nb: "Optiske kontakter", fi: "Optiset liittimet", zh: "光纤连接器" },
  tension: { pl: "Naciąg światłowodu", en: "Fibre tension", uk: "Натяг волокна", de: "Faserzugkraft", fr: "Tension de la fibre", it: "Tensione della fibra", sv: "Fiberdragkraft", da: "Fibertræk", nb: "Fiberstrekk", fi: "Kuidun vetovoima", zh: "光纤张力" },
  fiberWeight: { pl: "Masa światłowodu", en: "Fibre weight", uk: "Маса волокна", de: "Fasergewicht", fr: "Poids de la fibre", it: "Peso della fibra", sv: "Fibervikt", da: "Fibervægt", nb: "Fibervekt", fi: "Kuidun paino", zh: "光纤重量" },
  sheath: { pl: "Osłona", en: "Sheath", uk: "Оболонка", de: "Ummantelung", fr: "Gaine", it: "Guaina", sv: "Mantel", da: "Kappe", nb: "Kappe", fi: "Vaippa", zh: "护套" },
  colour: { pl: "Kolor włókna", en: "Fibre colour", uk: "Колір волокна", de: "Faserfarbe", fr: "Couleur de la fibre", it: "Colore della fibra", sv: "Fiberfärg", da: "Fiberfarve", nb: "Fiberfarge", fi: "Kuidun väri", zh: "光纤颜色" },
  temperature: { pl: "Temperatura pracy", en: "Operating temperature", uk: "Робоча температура", de: "Betriebstemperatur", fr: "Température de fonctionnement", it: "Temperatura di esercizio", sv: "Drifttemperatur", da: "Driftstemperatur", nb: "Driftstemperatur", fi: "Käyttölämpötila", zh: "工作温度" },
  housing: { pl: "Obudowa szpuli", en: "Spool housing", uk: "Корпус котушки", de: "Spulengehäuse", fr: "Boîtier de la bobine", it: "Alloggiamento della bobina", sv: "Spolhus", da: "Spolehus", nb: "Spolehus", fi: "Kelan kotelo", zh: "线轴外壳" },
  storage: { pl: "Przechowywanie", en: "Storage", uk: "Зберігання", de: "Lagerung", fr: "Stockage", it: "Conservazione", sv: "Förvaring", da: "Opbevaring", nb: "Oppbevaring", fi: "Säilytys", zh: "储存" },
  assembly: { pl: "Kontrola jakości i wysyłka", en: "Quality control and dispatch", uk: "Контроль якості та відправлення", de: "Qualitätskontrolle und Versand", fr: "Contrôle qualité et expédition", it: "Controllo qualità e spedizione", sv: "Kvalitetskontroll och leverans", da: "Kvalitetskontrol og afsendelse", nb: "Kvalitetskontroll og forsendelse", fi: "Laadunvalvonta ja lähetys", zh: "质量检验与发货" },
};
const TYPICAL = { pl: "typowo", en: "typical", uk: "типово", de: "typisch", fr: "typique", it: "tipico", sv: "typiskt", da: "typisk", nb: "typisk", fi: "tyypillinen", zh: "典型值" };
const SHEATH = { pl: "kevlar / PVC / żywica / tusz", en: "Kevlar / PVC / resin / ink", uk: "кевлар / ПВХ / смола / фарба", de: "Kevlar / PVC / Harz / Tinte", fr: "Kevlar / PVC / résine / encre", it: "Kevlar / PVC / resina / inchiostro", sv: "kevlar / PVC / harts / bläck", da: "kevlar / PVC / harpiks / blæk", nb: "kevlar / PVC / harpiks / blekk", fi: "kevlar / PVC / hartsi / muste", zh: "凯夫拉 / PVC / 树脂 / 油墨" };
const COLOUR = { pl: "bezbarwny, przezroczysty", en: "colourless, transparent", uk: "безбарвне, прозоре", de: "farblos, transparent", fr: "incolore, transparente", it: "incolore, trasparente", sv: "färglös, transparent", da: "farveløs, transparent", nb: "fargeløs, transparent", fi: "väritön, läpinäkyvä", zh: "无色，透明" };
const ABS_BLACK = { pl: "ABS, czarna", en: "ABS, black", uk: "ABS, чорний", de: "ABS, schwarz", fr: "ABS, noir", it: "ABS, nero", sv: "ABS, svart", da: "ABS, sort", nb: "ABS, svart", fi: "ABS, musta", zh: "ABS，黑色" };
// Supplier answers of 2026-12 (storage conditions, OTDR report per spool on request).
export const STORAGE = { pl: "w ciemnym miejscu, 10–30 °C", en: "in a dark place, 10–30 °C", uk: "у темному місці, 10–30 °C", de: "dunkel, bei 10–30 °C", fr: "à l’abri de la lumière, 10–30 °C", it: "al buio, 10–30 °C", sv: "mörkt, 10–30 °C", da: "mørkt, 10–30 °C", nb: "mørkt, 10–30 °C", fi: "pimeässä, 10–30 °C", zh: "避光储存，10–30 °C" };
/** Paragraph appended to every spool description (before the closing origin line). */
export const SPOOL_TEST_NOTE = {
  pl: "Na życzenie do szpuli dołączany jest protokół pomiaru OTDR (długość i tłumienność). Szpule należy przechowywać w ciemnym miejscu w temperaturze 10–30 °C, a przed użyciem zaleca się sprawdzenie łącza miernikiem mocy optycznej.",
  en: "An OTDR test report (length and attenuation) is available for each spool on request. Store spools in a dark place at 10–30 °C; checking the link with an optical power meter before use is recommended.",
  uk: "На запит до котушки додається протокол вимірювання OTDR (довжина та загасання). Котушки слід зберігати в темному місці за температури 10–30 °C, а перед використанням рекомендується перевірити лінію вимірювачем оптичної потужності.",
  de: "Auf Wunsch liegt jeder Spule ein OTDR-Messprotokoll (Länge und Dämpfung) bei. Spulen dunkel bei 10–30 °C lagern; vor dem Einsatz wird eine Prüfung der Verbindung mit einem optischen Leistungsmesser empfohlen.",
  fr: "Sur demande, un rapport de mesure OTDR (longueur et atténuation) est fourni avec chaque bobine. Stocker les bobines à l’abri de la lumière entre 10 et 30 °C ; il est recommandé de vérifier la liaison avec un wattmètre optique avant utilisation.",
  it: "Su richiesta, ogni bobina è accompagnata da un rapporto di misura OTDR (lunghezza e attenuazione). Conservare le bobine al buio a 10–30 °C; prima dell’uso si consiglia di verificare il collegamento con un misuratore di potenza ottica.",
  sv: "På begäran medföljer ett OTDR-mätprotokoll (längd och dämpning) varje spole. Förvara spolarna mörkt vid 10–30 °C; före användning rekommenderas en kontroll av länken med en optisk effektmätare.",
  da: "På anmodning medfølger en OTDR-måleprotokol (længde og dæmpning) til hver spole. Opbevar spolerne mørkt ved 10–30 °C; før brug anbefales det at kontrollere forbindelsen med en optisk effektmåler.",
  nb: "På forespørsel følger en OTDR-måleprotokoll (lengde og demping) med hver spole. Oppbevar spolene mørkt ved 10–30 °C; før bruk anbefales det å kontrollere forbindelsen med en optisk effektmåler.",
  fi: "Pyynnöstä kelan mukana toimitetaan OTDR-mittauspöytäkirja (pituus ja vaimennus). Kelat säilytetään pimeässä 10–30 °C:n lämpötilassa, ja ennen käyttöä yhteys on suositeltavaa tarkistaa optisella tehomittarilla.",
  zh: "可应要求为每个线轴提供 OTDR 测试报告（长度和衰减）。线轴应在 10–30 °C 下避光储存；建议使用前用光功率计检查链路。",
};
/** Customs tariff code of the spools (supplier, 2026-12). */
export const SPOOL_HS_CODE = "8544700000";

export const POLAND = { pl: "Polska", en: "Poland", uk: "Польща", de: "Polen", fr: "Pologne", it: "Polonia", sv: "Polen", da: "Polen", nb: "Polen", fi: "Puola", zh: "波兰" };

export function spoolSpecs(km) {
  const s = SPOOLS[km];
  const row = (key, value) => ({ label: SPOOL_LABELS[key], value });
  const att = (max, typ) => perLocale((l) => dec(l, `≤ ${max} dB/km (${TYPICAL[l]} ${typ} dB/km)`));
  return [
    row("fiberType", "G.657A2"),
    row("diameter", perLocale((l) => dec(l, "0.25 mm"))),
    row("att1310", att("0.35", "0.329")),
    row("att1550", att("0.25", "0.185")),
    row("insertion", perLocale((l) => dec(l, "≤ 0.3 dB"))),
    row("connectors", "FC/FC"),
    row("tension", "60 N"),
    row("fiberWeight", "80 g/km"),
    row("sheath", SHEATH),
    row("colour", COLOUR),
    row("temperature", "−40 °C … +85 °C"),
    ...(s.noShellInfo ? [] : [row("housing", ABS_BLACK)]),
    row("storage", STORAGE),
    row("assembly", POLAND),
  ];
}

/** Descriptions per locale; `km` is the spool length. */
export const SPOOL_TEXT = {
  pl: (km) => ({
    short: `Szpula ${km} km ze światłowodem G.657A2 (0,25 mm), tłumienność typowo 0,185 dB/km przy 1550 nm, złącza FC/FC. Kontrola jakości i wysyłka z Polski.`,
    body: `**Szpula światłowodowa TMFiber ${km} km** do przewodowej łączności z bezzałogowcami.\n\nŚwiatłowód G.657A2 jest odporny na zginanie i ma bardzo niską tłumienność (typowo 0,185 dB/km przy 1550 nm). Osłona z kevlaru, PVC i żywicy chroni włókno w trudnych warunkach, a łącze światłowodowe jest całkowicie odporne na zakłócenia elektromagnetyczne.\n\nKompaktowa konstrukcja i mała masa sprawdzają się tam, gdzie liczy się każdy gram: w łączności z bezzałogowcami, na platformach wysokościowych i w systemach podwodnych.\n\nKontrola jakości i wysyłka z Polski.`,
    box: `Szpula światłowodowa ${km} km\nDysza wylotowa prosta\nDysza wylotowa zakrzywiona`,
  }),
  en: (km) => ({
    short: `${km} km spool with G.657A2 fibre (0.25 mm), typical attenuation 0.185 dB/km at 1550 nm, FC/FC connectors. Quality control and dispatch from Poland.`,
    body: `**TMFiber ${km} km fibre-optic spool** for tethered communication with unmanned vehicles.\n\nThe G.657A2 fibre is bend-insensitive and has very low attenuation (typically 0.185 dB/km at 1550 nm). A Kevlar, PVC and resin sheath protects the fibre in harsh conditions, and the fibre link is completely immune to electromagnetic interference.\n\nThe compact, lightweight design suits applications where every gram counts: unmanned vehicle communication, high-altitude platforms and underwater systems.\n\nQuality control and dispatch from Poland.`,
    box: `Fibre-optic spool ${km} km\nStraight outlet nozzle\nCurved outlet nozzle`,
  }),
  uk: (km) => ({
    short: `Котушка ${km} км з волокном G.657A2 (0,25 мм), типове загасання 0,185 дБ/км на 1550 нм, роз’єми FC/FC. Контроль якості та відправлення з Польщі.`,
    body: `**Оптоволоконна котушка TMFiber ${km} км** для дротового зв’язку з безпілотниками.\n\nВолокно G.657A2 стійке до вигинів і має дуже низьке загасання (типово 0,185 дБ/км на 1550 нм). Оболонка з кевлару, ПВХ і смоли захищає волокно у складних умовах, а оптоволоконна лінія повністю несприйнятлива до електромагнітних завад.\n\nКомпактна та легка конструкція підходить там, де важить кожен грам: для зв’язку з безпілотниками, висотних платформ і підводних систем.\n\nКонтроль якості та відправлення з Польщі.`,
    box: `Оптоволоконна котушка ${km} км\nПряма вихідна насадка\nВигнута вихідна насадка`,
  }),
  de: (km) => ({
    short: `Spule ${km} km mit G.657A2-Faser (0,25 mm), typische Dämpfung 0,185 dB/km bei 1550 nm, FC/FC-Stecker. Qualitätskontrolle und Versand aus Polen.`,
    body: `**TMFiber Glasfaserspule ${km} km** für die kabelgebundene Kommunikation mit unbemannten Fahrzeugen.\n\nDie G.657A2-Faser ist biegeunempfindlich und hat eine sehr geringe Dämpfung (typisch 0,185 dB/km bei 1550 nm). Eine Ummantelung aus Kevlar, PVC und Harz schützt die Faser unter rauen Bedingungen, und die Glasfaserverbindung ist vollständig immun gegen elektromagnetische Störungen.\n\nDie kompakte, leichte Bauweise eignet sich überall dort, wo jedes Gramm zählt: für die Kommunikation mit unbemannten Fahrzeugen, Höhenplattformen und Unterwassersysteme.\n\nQualitätskontrolle und Versand aus Polen.`,
    box: `Glasfaserspule ${km} km\nGerade Auslassdüse\nGebogene Auslassdüse`,
  }),
  fr: (km) => ({
    short: `Bobine de ${km} km avec fibre G.657A2 (0,25 mm), atténuation typique 0,185 dB/km à 1550 nm, connecteurs FC/FC. Contrôle qualité et expédition depuis la Pologne.`,
    body: `**Bobine de fibre optique TMFiber ${km} km** pour la communication filaire avec des véhicules sans pilote.\n\nLa fibre G.657A2 est insensible aux courbures et présente une très faible atténuation (typiquement 0,185 dB/km à 1550 nm). Une gaine en Kevlar, PVC et résine protège la fibre en conditions difficiles, et la liaison optique est totalement insensible aux perturbations électromagnétiques.\n\nSa conception compacte et légère convient là où chaque gramme compte : communication avec des véhicules sans pilote, plateformes en haute altitude et systèmes sous-marins.\n\nContrôle qualité et expédition depuis la Pologne.`,
    box: `Bobine de fibre optique ${km} km\nBuse de sortie droite\nBuse de sortie coudée`,
  }),
  it: (km) => ({
    short: `Bobina da ${km} km con fibra G.657A2 (0,25 mm), attenuazione tipica 0,185 dB/km a 1550 nm, connettori FC/FC. Controllo qualità e spedizione dalla Polonia.`,
    body: `**Bobina in fibra ottica TMFiber ${km} km** per la comunicazione cablata con veicoli senza pilota.\n\nLa fibra G.657A2 è insensibile alle curvature e ha un’attenuazione molto bassa (tipicamente 0,185 dB/km a 1550 nm). Una guaina in Kevlar, PVC e resina protegge la fibra in condizioni difficili e il collegamento in fibra è completamente immune alle interferenze elettromagnetiche.\n\nIl design compatto e leggero è adatto dove ogni grammo conta: comunicazione con veicoli senza pilota, piattaforme ad alta quota e sistemi subacquei.\n\nControllo qualità e spedizione dalla Polonia.`,
    box: `Bobina in fibra ottica ${km} km\nUgello di uscita dritto\nUgello di uscita curvo`,
  }),
  sv: (km) => ({
    short: `Spole ${km} km med G.657A2-fiber (0,25 mm), typisk dämpning 0,185 dB/km vid 1550 nm, FC/FC-kontakter. Kvalitetskontroll och leverans från Polen.`,
    body: `**TMFiber fiberoptisk spole ${km} km** för trådbunden kommunikation med obemannade farkoster.\n\nG.657A2-fibern är böjtålig och har mycket låg dämpning (typiskt 0,185 dB/km vid 1550 nm). En mantel av kevlar, PVC och harts skyddar fibern under svåra förhållanden, och fiberlänken är helt immun mot elektromagnetiska störningar.\n\nDen kompakta och lätta konstruktionen passar där varje gram räknas: kommunikation med obemannade farkoster, höghöjdsplattformar och undervattenssystem.\n\nKvalitetskontroll och leverans från Polen.`,
    box: `Fiberoptisk spole ${km} km\nRakt utloppsmunstycke\nBöjt utloppsmunstycke`,
  }),
  da: (km) => ({
    short: `Spole ${km} km med G.657A2-fiber (0,25 mm), typisk dæmpning 0,185 dB/km ved 1550 nm, FC/FC-stik. Kvalitetskontrol og afsendelse fra Polen.`,
    body: `**TMFiber fiberoptisk spole ${km} km** til kablet kommunikation med ubemandede fartøjer.\n\nG.657A2-fiberen er bøjningsufølsom og har meget lav dæmpning (typisk 0,185 dB/km ved 1550 nm). En kappe af kevlar, PVC og harpiks beskytter fiberen under barske forhold, og fiberforbindelsen er fuldstændig immun over for elektromagnetiske forstyrrelser.\n\nDen kompakte og lette konstruktion egner sig, hvor hvert gram tæller: kommunikation med ubemandede fartøjer, højdeplatforme og undervandssystemer.\n\nKvalitetskontrol og afsendelse fra Polen.`,
    box: `Fiberoptisk spole ${km} km\nLige udløbsdyse\nBøjet udløbsdyse`,
  }),
  nb: (km) => ({
    short: `Spole ${km} km med G.657A2-fiber (0,25 mm), typisk demping 0,185 dB/km ved 1550 nm, FC/FC-kontakter. Kvalitetskontroll og forsendelse fra Polen.`,
    body: `**TMFiber fiberoptisk spole ${km} km** for kablet kommunikasjon med ubemannede fartøy.\n\nG.657A2-fiberen er bøyeufølsom og har svært lav demping (typisk 0,185 dB/km ved 1550 nm). En kappe av kevlar, PVC og harpiks beskytter fiberen under krevende forhold, og fiberforbindelsen er fullstendig immun mot elektromagnetisk støy.\n\nDen kompakte og lette konstruksjonen passer der hvert gram teller: kommunikasjon med ubemannede fartøy, høydeplattformer og undervannssystemer.\n\nKvalitetskontroll og forsendelse fra Polen.`,
    box: `Fiberoptisk spole ${km} km\nRett utløpsdyse\nBøyd utløpsdyse`,
  }),
  fi: (km) => ({
    short: `${km} km:n kela, G.657A2-kuitu (0,25 mm), tyypillinen vaimennus 0,185 dB/km 1550 nm:ssä, FC/FC-liittimet. Laadunvalvonta ja lähetys Puolasta.`,
    body: `**TMFiber-valokuitukela ${km} km** langalliseen tiedonsiirtoon miehittämättömien alusten kanssa.\n\nG.657A2-kuitu kestää taivutusta, ja sen vaimennus on hyvin pieni (tyypillisesti 0,185 dB/km 1550 nm:ssä). Kevlarista, PVC:stä ja hartsista tehty vaippa suojaa kuitua vaativissa olosuhteissa, ja kuituyhteys on täysin immuuni sähkömagneettisille häiriöille.\n\nKompakti ja kevyt rakenne sopii käyttöön, jossa jokainen gramma ratkaisee: miehittämättömien alusten tiedonsiirtoon, korkealla toimiviin alustoihin ja vedenalaisiin järjestelmiin.\n\nLaadunvalvonta ja lähetys Puolasta.`,
    box: `Valokuitukela ${km} km\nSuora ulostulosuutin\nTaivutettu ulostulosuutin`,
  }),
  zh: (km) => ({
    short: `${km} km 线轴，G.657A2 光纤（0.25 mm），1550 nm 典型衰减 0.185 dB/km，FC/FC 连接器。质量检验，从波兰发货。`,
    body: `**TMFiber ${km} km 光纤线轴**，用于无人载具的有线通信。\n\nG.657A2 光纤抗弯曲，衰减极低（1550 nm 典型值 0.185 dB/km）。凯夫拉、PVC 和树脂护套可在恶劣条件下保护光纤，光纤链路完全不受电磁干扰影响。\n\n结构紧凑轻巧，适用于对重量要求严格的场合：无人载具通信、高空平台和水下系统。\n\n质量检验，从波兰发货。`,
    box: `光纤线轴 ${km} km\n直出线嘴\n弯出线嘴`,
  }),
};

/** Names and slugs for new lengths follow the existing 5 km product, e.g. "Szpula światłowodowa 5 km". */
export const SPOOL_NAME = {
  pl: (km) => [`Szpula światłowodowa ${km} km`, `szpula-swiatlowodowa-${km}-km`],
  en: (km) => [`Fibre-optic spool ${km} km`, `fibre-optic-spool-${km}-km`],
  uk: (km) => [`Оптоволоконна котушка ${km} км`, `optovolokonna-kotushka-${km}-km`],
  de: (km) => [`Glasfaserspule ${km} km`, `glasfaserspule-${km}-km`],
  fr: (km) => [`Bobine de fibre optique ${km} km`, `bobine-fibre-optique-${km}-km`],
  it: (km) => [`Bobina in fibra ottica ${km} km`, `bobina-fibra-ottica-${km}-km`],
  sv: (km) => [`Fiberoptisk spole ${km} km`, `fiberoptisk-spole-${km}-km`],
  da: (km) => [`Fiberoptisk spole ${km} km`, `fiberoptisk-spole-${km}-km`],
  nb: (km) => [`Fiberoptisk spole ${km} km`, `fiberoptisk-spole-${km}-km`],
  fi: (km) => [`Valokuitukela ${km} km`, `valokuitukela-${km}-km`],
  zh: (km) => [`光纤线轴 ${km} km`, `fibre-optic-spool-${km}-km`],
};

// ------------------------------------------------------------------ modules (PDF pages 37–40)
const ML = {
  function: { pl: "Przesyłane sygnały", en: "Transmitted signals", uk: "Сигнали, що передаються", de: "Übertragene Signale", fr: "Signaux transmis", it: "Segnali trasmessi", sv: "Överförda signaler", da: "Overførte signaler", nb: "Overførte signaler", fi: "Siirrettävät signaalit", zh: "传输信号" },
  power: { pl: "Zasilanie", en: "Power supply", uk: "Живлення", de: "Stromversorgung", fr: "Alimentation", it: "Alimentazione", sv: "Strömförsörjning", da: "Strømforsyning", nb: "Strømforsyning", fi: "Virransyöttö", zh: "电源" },
  protocols: { pl: "Protokoły sterowania", en: "Control protocols", uk: "Протоколи керування", de: "Steuerprotokolle", fr: "Protocoles de commande", it: "Protocolli di controllo", sv: "Styrprotokoll", da: "Styreprotokoller", nb: "Styreprotokoller", fi: "Ohjausprotokollat", zh: "控制协议" },
  optical: { pl: "Interfejs optyczny", en: "Optical interface", uk: "Оптичний інтерфейс", de: "Optische Schnittstelle", fr: "Interface optique", it: "Interfaccia ottica", sv: "Optiskt gränssnitt", da: "Optisk interface", nb: "Optisk grensesnitt", fi: "Optinen liitäntä", zh: "光接口" },
  data: { pl: "Interfejsy danych", en: "Data interfaces", uk: "Інтерфейси даних", de: "Datenschnittstellen", fr: "Interfaces de données", it: "Interfacce dati", sv: "Datagränssnitt", da: "Datainterfaces", nb: "Datagrensesnitt", fi: "Dataliitännät", zh: "数据接口" },
  video: { pl: "Wyjścia wideo", en: "Video outputs", uk: "Відеовиходи", de: "Videoausgänge", fr: "Sorties vidéo", it: "Uscite video", sv: "Videoutgångar", da: "Videoudgange", nb: "Videoutganger", fi: "Videolähdöt", zh: "视频输出" },
  housing: { pl: "Obudowa", en: "Housing", uk: "Корпус", de: "Gehäuse", fr: "Boîtier", it: "Custodia", sv: "Hölje", da: "Kabinet", nb: "Kabinett", fi: "Kotelo", zh: "外壳" },
  leds: { pl: "Kontrolki", en: "Indicator lights", uk: "Індикатори", de: "Anzeigeleuchten", fr: "Voyants", it: "Spie", sv: "Indikatorlampor", da: "Indikatorlamper", nb: "Indikatorlamper", fi: "Merkkivalot", zh: "指示灯" },
  assembly: SPOOL_LABELS.assembly,
};
const SIGNALS = { pl: "Ethernet 10/100 Mb/s, wideo analogowe, sygnały TTL", en: "10/100 Mbit/s Ethernet, analogue video, TTL signals", uk: "Ethernet 10/100 Мбіт/с, аналогове відео, сигнали TTL", de: "Ethernet 10/100 Mbit/s, analoges Video, TTL-Signale", fr: "Ethernet 10/100 Mbit/s, vidéo analogique, signaux TTL", it: "Ethernet 10/100 Mbit/s, video analogico, segnali TTL", sv: "Ethernet 10/100 Mbit/s, analog video, TTL-signaler", da: "Ethernet 10/100 Mbit/s, analog video, TTL-signaler", nb: "Ethernet 10/100 Mbit/s, analog video, TTL-signaler", fi: "Ethernet 10/100 Mbit/s, analoginen video, TTL-signaalit", zh: "10/100 Mbit/s 以太网、模拟视频、TTL 信号" };
const OPTICAL = { pl: "jednomodowy, jednowłóknowy, FC, do 40 km", en: "single-mode, single-fibre, FC, up to 40 km", uk: "одномодовий, одноволоконний, FC, до 40 км", de: "Singlemode, Einzelfaser, FC, bis 40 km", fr: "monomode, monofibre, FC, jusqu’à 40 km", it: "monomodale, fibra singola, FC, fino a 40 km", sv: "singelmod, enfiber, FC, upp till 40 km", da: "singlemode, enkeltfiber, FC, op til 40 km", nb: "singelmodus, enkeltfiber, FC, opptil 40 km", fi: "yksimuoto, yksikuituinen, FC, enintään 40 km", zh: "单模、单纤、FC，最远 40 km" };

export const MODULES = {
  "MOD-SKY": {
    kg: 0.035,
    dims: { length: 70, width: 50, height: 16 },
    specs: [
      { label: ML.function, value: SIGNALS },
      { label: ML.power, value: "DC 5–27 V" },
      { label: ML.protocols, value: "SBUS, CRSF" },
      { label: ML.optical, value: OPTICAL },
      { label: ML.data, value: "GH1.25-8P, RJ45 100 Mbit/s" },
      { label: ML.leds, value: "PWR, SYC" },
      { label: ML.assembly, value: POLAND },
    ],
    text: {
      pl: ["Optyczny nadajnik-odbiornik na pokład bezzałogowca: Ethernet, wideo analogowe i sygnały TTL przez światłowód, masa 35 g. Kontrola jakości i wysyłka z Polski.", "**Moduł pokładowy sky** to optyczny nadajnik-odbiornik montowany na bezzałogowcu. Zamienia sygnały elektryczne – dane Ethernet 10/100 Mb/s, wideo analogowe i sygnały sterujące TTL – na sygnał optyczny przesyłany szpulą światłowodową. Po drugiej stronie moduł naziemny ground zamienia go z powrotem. Łącze jest całkowicie odporne na zakłócenia elektromagnetyczne.\n\nObsługuje protokoły SBUS i CRSF. Płytka ma wymiary 70 × 50 × 16 mm i waży 35 g. Zasięg zależy od urządzeń końcowych i tłumienności użytej szpuli.\n\nKontrola jakości i wysyłka z Polski."],
      en: ["Airborne optical transceiver: Ethernet, analogue video and TTL signals over fibre, weight 35 g. Quality control and dispatch from Poland.", "The **Sky airborne module** is an optical transceiver mounted on the unmanned vehicle. It converts electrical signals – 10/100 Mbit/s Ethernet data, analogue video and TTL control signals – into an optical signal sent through the fibre-optic spool. At the other end, the ground module converts it back. The link is completely immune to electromagnetic interference.\n\nSupports the SBUS and CRSF protocols. The board measures 70 × 50 × 16 mm and weighs 35 g. The range depends on the terminal equipment and the attenuation of the spool used.\n\nQuality control and dispatch from Poland."],
      uk: ["Бортовий оптичний приймач-передавач: Ethernet, аналогове відео та сигнали TTL по оптоволокну, маса 35 г. Контроль якості та відправлення з Польщі.", "**Бортовий модуль sky** – оптичний приймач-передавач, що встановлюється на безпілотник. Він перетворює електричні сигнали – дані Ethernet 10/100 Мбіт/с, аналогове відео та керувальні сигнали TTL – на оптичний сигнал, що передається оптоволоконною котушкою. На іншому кінці наземний модуль ground перетворює його назад. Лінія повністю несприйнятлива до електромагнітних завад.\n\nПідтримує протоколи SBUS і CRSF. Розміри плати – 70 × 50 × 16 мм, маса – 35 г. Дальність залежить від кінцевого обладнання та загасання використаної котушки.\n\nКонтроль якості та відправлення з Польщі."],
      de: ["Optischer Bord-Transceiver: Ethernet, analoges Video und TTL-Signale über Glasfaser, Gewicht 35 g. Qualitätskontrolle und Versand aus Polen.", "Das **Bordmodul sky** ist ein optischer Transceiver, der am unbemannten Fahrzeug montiert wird. Es wandelt elektrische Signale – Ethernet-Daten mit 10/100 Mbit/s, analoges Video und TTL-Steuersignale – in ein optisches Signal um, das über die Glasfaserspule übertragen wird. Am anderen Ende wandelt das Bodenmodul ground es zurück. Die Verbindung ist vollständig immun gegen elektromagnetische Störungen.\n\nUnterstützt die Protokolle SBUS und CRSF. Die Platine misst 70 × 50 × 16 mm und wiegt 35 g. Die Reichweite hängt von den Endgeräten und der Dämpfung der verwendeten Spule ab.\n\nQualitätskontrolle und Versand aus Polen."],
      fr: ["Émetteur-récepteur optique embarqué : Ethernet, vidéo analogique et signaux TTL par fibre, poids 35 g. Contrôle qualité et expédition depuis la Pologne.", "Le **module embarqué sky** est un émetteur-récepteur optique monté sur le véhicule sans pilote. Il convertit les signaux électriques – données Ethernet 10/100 Mbit/s, vidéo analogique et signaux de commande TTL – en un signal optique transmis par la bobine de fibre optique. À l’autre extrémité, le module au sol ground le reconvertit. La liaison est totalement insensible aux perturbations électromagnétiques.\n\nCompatible avec les protocoles SBUS et CRSF. La carte mesure 70 × 50 × 16 mm et pèse 35 g. La portée dépend des équipements terminaux et de l’atténuation de la bobine utilisée.\n\nContrôle qualité et expédition depuis la Pologne."],
      it: ["Ricetrasmettitore ottico di bordo: Ethernet, video analogico e segnali TTL in fibra, peso 35 g. Controllo qualità e spedizione dalla Polonia.", "Il **modulo di bordo sky** è un ricetrasmettitore ottico montato sul veicolo senza pilota. Converte i segnali elettrici – dati Ethernet 10/100 Mbit/s, video analogico e segnali di controllo TTL – in un segnale ottico trasmesso attraverso la bobina in fibra ottica. All’altra estremità il modulo di terra ground lo riconverte. Il collegamento è completamente immune alle interferenze elettromagnetiche.\n\nSupporta i protocolli SBUS e CRSF. La scheda misura 70 × 50 × 16 mm e pesa 35 g. La portata dipende dalle apparecchiature terminali e dall’attenuazione della bobina utilizzata.\n\nControllo qualità e spedizione dalla Polonia."],
      sv: ["Luftburen optisk transceiver: Ethernet, analog video och TTL-signaler via fiber, vikt 35 g. Kvalitetskontroll och leverans från Polen.", "Den **luftburna modulen sky** är en optisk transceiver som monteras på den obemannade farkosten. Den omvandlar elektriska signaler – Ethernetdata 10/100 Mbit/s, analog video och TTL-styrsignaler – till en optisk signal som överförs via den fiberoptiska spolen. I andra änden omvandlar markmodulen ground den tillbaka. Länken är helt immun mot elektromagnetiska störningar.\n\nStöder protokollen SBUS och CRSF. Kretskortet mäter 70 × 50 × 16 mm och väger 35 g. Räckvidden beror på slututrustningen och dämpningen i den använda spolen.\n\nKvalitetskontroll och leverans från Polen."],
      da: ["Luftbåren optisk transceiver: Ethernet, analog video og TTL-signaler via fiber, vægt 35 g. Kvalitetskontrol og afsendelse fra Polen.", "Det **luftbårne modul sky** er en optisk transceiver, der monteres på det ubemandede fartøj. Det omdanner elektriske signaler – Ethernet-data 10/100 Mbit/s, analog video og TTL-styresignaler – til et optisk signal, der sendes gennem den fiberoptiske spole. I den anden ende omdanner jordmodulet ground det tilbage. Forbindelsen er fuldstændig immun over for elektromagnetiske forstyrrelser.\n\nUnderstøtter protokollerne SBUS og CRSF. Printet måler 70 × 50 × 16 mm og vejer 35 g. Rækkevidden afhænger af slutudstyret og dæmpningen i den anvendte spole.\n\nKvalitetskontrol og afsendelse fra Polen."],
      nb: ["Luftbåren optisk transceiver: Ethernet, analog video og TTL-signaler via fiber, vekt 35 g. Kvalitetskontroll og forsendelse fra Polen.", "Den **luftbårne modulen sky** er en optisk transceiver som monteres på det ubemannede fartøyet. Den gjør om elektriske signaler – Ethernet-data 10/100 Mbit/s, analog video og TTL-styresignaler – til et optisk signal som sendes gjennom den fiberoptiske spolen. I den andre enden gjør bakkemodulen ground det om igjen. Forbindelsen er fullstendig immun mot elektromagnetisk støy.\n\nStøtter protokollene SBUS og CRSF. Kretskortet måler 70 × 50 × 16 mm og veier 35 g. Rekkevidden avhenger av sluttutstyret og dempingen i spolen som brukes.\n\nKvalitetskontroll og forsendelse fra Polen."],
      fi: ["Ilma-aluksen optinen lähetin-vastaanotin: Ethernet, analoginen video ja TTL-signaalit valokuitua pitkin, paino 35 g. Laadunvalvonta ja lähetys Puolasta.", "**Ilmamoduuli sky** on miehittämättömään alukseen asennettava optinen lähetin-vastaanotin. Se muuntaa sähköiset signaalit – Ethernet-datan 10/100 Mbit/s, analogisen videon ja TTL-ohjaussignaalit – optiseksi signaaliksi, joka kulkee valokuitukelan kautta. Toisessa päässä maamoduuli ground muuntaa sen takaisin. Yhteys on täysin immuuni sähkömagneettisille häiriöille.\n\nTukee SBUS- ja CRSF-protokollia. Piirilevyn mitat ovat 70 × 50 × 16 mm ja paino 35 g. Kantama riippuu päätelaitteista ja käytetyn kelan vaimennuksesta.\n\nLaadunvalvonta ja lähetys Puolasta."],
      zh: ["机载光端机：通过光纤传输以太网、模拟视频和 TTL 信号，重量 35 g。质量检验，从波兰发货。", "**sky 机载模块**是安装在无人载具上的光端机。它将电信号（10/100 Mbit/s 以太网数据、模拟视频和 TTL 控制信号）转换为光信号，通过光纤线轴传输。在另一端，ground 地面模块将其还原。该链路完全不受电磁干扰影响。\n\n支持 SBUS 和 CRSF 协议。电路板尺寸 70 × 50 × 16 mm，重量 35 g。传输距离取决于终端设备和所用线轴的衰减。\n\n质量检验，从波兰发货。"],
    },
    images: [
      { file: "z_pdf/modul_sky.jpg", alt: { pl: "Moduł pokładowy sky w obudowie", en: "Sky airborne module in its housing" } },
      { file: "z_pdf/modul_sky_plytka.jpg", alt: { pl: "Płytka modułu pokładowego sky", en: "Sky airborne module board" } },
      { file: "z_pdf/moduly_sky_ground.jpg", alt: { pl: "Moduł pokładowy sky i moduł naziemny ground", en: "Sky airborne module and ground module" } },
    ],
  },
  "MOD-GND": {
    kg: 0.22,
    dims: { length: 105, width: 70, height: 28 },
    specs: [
      { label: ML.function, value: SIGNALS },
      { label: ML.power, value: "DC 5–27 V, XT60" },
      { label: ML.protocols, value: "CRSF-PPM, SBUS-PPM" },
      { label: ML.optical, value: OPTICAL },
      { label: ML.video, value: { pl: "BNC (wideo analogowe), RJ45 100 Mb/s (wideo IP HD)", en: "BNC (analogue video), RJ45 100 Mbit/s (HD IP video)", uk: "BNC (аналогове відео), RJ45 100 Мбіт/с (IP-відео HD)", de: "BNC (analoges Video), RJ45 100 Mbit/s (HD-IP-Video)", fr: "BNC (vidéo analogique), RJ45 100 Mbit/s (vidéo IP HD)", it: "BNC (video analogico), RJ45 100 Mbit/s (video IP HD)", sv: "BNC (analog video), RJ45 100 Mbit/s (HD IP-video)", da: "BNC (analog video), RJ45 100 Mbit/s (HD IP-video)", nb: "BNC (analog video), RJ45 100 Mbit/s (HD IP-video)", fi: "BNC (analoginen video), RJ45 100 Mbit/s (HD IP -video)", zh: "BNC（模拟视频）、RJ45 100 Mbit/s（高清 IP 视频）" } },
      { label: ML.data, value: "GH1.25-8P" },
      { label: ML.housing, value: { pl: "metalowa, nabiurkowa", en: "metal, desktop", uk: "металевий, настільний", de: "Metall, Tischgerät", fr: "métallique, de bureau", it: "metallica, da tavolo", sv: "metall, bordsmodell", da: "metal, bordmodel", nb: "metall, bordmodell", fi: "metallinen, pöytämalli", zh: "金属，桌面式" } },
      { label: ML.leds, value: "PWR, SYC, Video, SDY" },
      { label: ML.assembly, value: POLAND },
    ],
    text: {
      pl: ["Optyczny nadajnik-odbiornik stacji naziemnej: wideo BNC i IP, Ethernet, sterowanie CRSF/SBUS, zasilanie XT60. Kontrola jakości i wysyłka z Polski.", "**Moduł naziemny ground** to optyczny nadajnik-odbiornik stacji operatora w metalowej obudowie nabiurkowej. Odbiera sygnał z modułu pokładowego sky przez szpulę światłowodową i udostępnia wideo analogowe (BNC), wideo IP w wysokiej rozdzielczości i dane (RJ45 100 Mb/s) oraz sygnały sterujące (GH1.25-8P). Łącze jest całkowicie odporne na zakłócenia elektromagnetyczne.\n\nObsługuje protokoły CRSF-PPM i SBUS-PPM. Zasilanie DC 5–27 V przez złącze XT60. Wymiary 105 × 70 × 28 mm, masa 220 g.\n\nKontrola jakości i wysyłka z Polski."],
      en: ["Ground station optical transceiver: BNC and IP video, Ethernet, CRSF/SBUS control, XT60 power. Quality control and dispatch from Poland.", "The **Ground module** is the operator station's optical transceiver in a metal desktop housing. It receives the signal from the sky airborne module through the fibre-optic spool and provides analogue video (BNC), HD IP video and data (RJ45 100 Mbit/s) and control signals (GH1.25-8P). The link is completely immune to electromagnetic interference.\n\nSupports the CRSF-PPM and SBUS-PPM protocols. Power supply DC 5–27 V via an XT60 connector. Dimensions 105 × 70 × 28 mm, weight 220 g.\n\nQuality control and dispatch from Poland."],
      uk: ["Оптичний приймач-передавач наземної станції: відео BNC та IP, Ethernet, керування CRSF/SBUS, живлення XT60. Контроль якості та відправлення з Польщі.", "**Наземний модуль ground** – оптичний приймач-передавач станції оператора в металевому настільному корпусі. Він приймає сигнал від бортового модуля sky через оптоволоконну котушку та надає аналогове відео (BNC), IP-відео високої роздільності й дані (RJ45 100 Мбіт/с), а також керувальні сигнали (GH1.25-8P). Лінія повністю несприйнятлива до електромагнітних завад.\n\nПідтримує протоколи CRSF-PPM і SBUS-PPM. Живлення DC 5–27 В через роз’єм XT60. Розміри 105 × 70 × 28 мм, маса 220 г.\n\nКонтроль якості та відправлення з Польщі."],
      de: ["Optischer Transceiver für die Bodenstation: BNC- und IP-Video, Ethernet, CRSF/SBUS-Steuerung, XT60-Stromversorgung. Qualitätskontrolle und Versand aus Polen.", "Das **Bodenmodul ground** ist der optische Transceiver der Bedienerstation im Metall-Tischgehäuse. Es empfängt das Signal des Bordmoduls sky über die Glasfaserspule und stellt analoges Video (BNC), HD-IP-Video und Daten (RJ45 100 Mbit/s) sowie Steuersignale (GH1.25-8P) bereit. Die Verbindung ist vollständig immun gegen elektromagnetische Störungen.\n\nUnterstützt die Protokolle CRSF-PPM und SBUS-PPM. Stromversorgung DC 5–27 V über einen XT60-Stecker. Abmessungen 105 × 70 × 28 mm, Gewicht 220 g.\n\nQualitätskontrolle und Versand aus Polen."],
      fr: ["Émetteur-récepteur optique de station au sol : vidéo BNC et IP, Ethernet, commande CRSF/SBUS, alimentation XT60. Contrôle qualité et expédition depuis la Pologne.", "Le **module au sol ground** est l’émetteur-récepteur optique du poste opérateur, dans un boîtier métallique de bureau. Il reçoit le signal du module embarqué sky par la bobine de fibre optique et fournit la vidéo analogique (BNC), la vidéo IP HD et les données (RJ45 100 Mbit/s) ainsi que les signaux de commande (GH1.25-8P). La liaison est totalement insensible aux perturbations électromagnétiques.\n\nCompatible avec les protocoles CRSF-PPM et SBUS-PPM. Alimentation DC 5–27 V par connecteur XT60. Dimensions 105 × 70 × 28 mm, poids 220 g.\n\nContrôle qualité et expédition depuis la Pologne."],
      it: ["Ricetrasmettitore ottico per stazione di terra: video BNC e IP, Ethernet, controllo CRSF/SBUS, alimentazione XT60. Controllo qualità e spedizione dalla Polonia.", "Il **modulo di terra ground** è il ricetrasmettitore ottico della postazione operatore, in custodia metallica da tavolo. Riceve il segnale del modulo di bordo sky attraverso la bobina in fibra ottica e fornisce video analogico (BNC), video IP HD e dati (RJ45 100 Mbit/s) e segnali di controllo (GH1.25-8P). Il collegamento è completamente immune alle interferenze elettromagnetiche.\n\nSupporta i protocolli CRSF-PPM e SBUS-PPM. Alimentazione DC 5–27 V tramite connettore XT60. Dimensioni 105 × 70 × 28 mm, peso 220 g.\n\nControllo qualità e spedizione dalla Polonia."],
      sv: ["Optisk transceiver för markstation: BNC- och IP-video, Ethernet, CRSF/SBUS-styrning, XT60-matning. Kvalitetskontroll och leverans från Polen.", "**Markmodulen ground** är operatörsstationens optiska transceiver i ett bordshölje av metall. Den tar emot signalen från den luftburna modulen sky via den fiberoptiska spolen och levererar analog video (BNC), HD IP-video och data (RJ45 100 Mbit/s) samt styrsignaler (GH1.25-8P). Länken är helt immun mot elektromagnetiska störningar.\n\nStöder protokollen CRSF-PPM och SBUS-PPM. Matning DC 5–27 V via XT60-kontakt. Mått 105 × 70 × 28 mm, vikt 220 g.\n\nKvalitetskontroll och leverans från Polen."],
      da: ["Optisk transceiver til jordstation: BNC- og IP-video, Ethernet, CRSF/SBUS-styring, XT60-strøm. Kvalitetskontrol og afsendelse fra Polen.", "**Jordmodulet ground** er operatørstationens optiske transceiver i et bordkabinet af metal. Det modtager signalet fra det luftbårne modul sky gennem den fiberoptiske spole og leverer analog video (BNC), HD IP-video og data (RJ45 100 Mbit/s) samt styresignaler (GH1.25-8P). Forbindelsen er fuldstændig immun over for elektromagnetiske forstyrrelser.\n\nUnderstøtter protokollerne CRSF-PPM og SBUS-PPM. Strømforsyning DC 5–27 V via XT60-stik. Mål 105 × 70 × 28 mm, vægt 220 g.\n\nKvalitetskontrol og afsendelse fra Polen."],
      nb: ["Optisk transceiver for bakkestasjon: BNC- og IP-video, Ethernet, CRSF/SBUS-styring, XT60-strøm. Kvalitetskontroll og forsendelse fra Polen.", "**Bakkemodulen ground** er operatørstasjonens optiske transceiver i et bordkabinett av metall. Den mottar signalet fra den luftbårne modulen sky gjennom den fiberoptiske spolen og leverer analog video (BNC), HD IP-video og data (RJ45 100 Mbit/s) samt styresignaler (GH1.25-8P). Forbindelsen er fullstendig immun mot elektromagnetisk støy.\n\nStøtter protokollene CRSF-PPM og SBUS-PPM. Strømforsyning DC 5–27 V via XT60-kontakt. Mål 105 × 70 × 28 mm, vekt 220 g.\n\nKvalitetskontroll og forsendelse fra Polen."],
      fi: ["Maa-aseman optinen lähetin-vastaanotin: BNC- ja IP-video, Ethernet, CRSF/SBUS-ohjaus, XT60-virransyöttö. Laadunvalvonta ja lähetys Puolasta.", "**Maamoduuli ground** on operaattoriaseman optinen lähetin-vastaanotin metallisessa pöytäkotelossa. Se vastaanottaa ilmamoduulin sky signaalin valokuitukelan kautta ja tarjoaa analogisen videon (BNC), HD IP -videon ja datan (RJ45 100 Mbit/s) sekä ohjaussignaalit (GH1.25-8P). Yhteys on täysin immuuni sähkömagneettisille häiriöille.\n\nTukee CRSF-PPM- ja SBUS-PPM-protokollia. Virransyöttö DC 5–27 V XT60-liittimen kautta. Mitat 105 × 70 × 28 mm, paino 220 g.\n\nLaadunvalvonta ja lähetys Puolasta."],
      zh: ["地面站光端机：BNC 和 IP 视频、以太网、CRSF/SBUS 控制、XT60 供电。质量检验，从波兰发货。", "**ground 地面模块**是操作站的光端机，采用金属桌面式外壳。它通过光纤线轴接收 sky 机载模块的信号，并提供模拟视频（BNC）、高清 IP 视频和数据（RJ45 100 Mbit/s）以及控制信号（GH1.25-8P）。该链路完全不受电磁干扰影响。\n\n支持 CRSF-PPM 和 SBUS-PPM 协议。通过 XT60 接口提供 DC 5–27 V 电源。尺寸 105 × 70 × 28 mm，重量 220 g。\n\n质量检验，从波兰发货。"],
    },
    images: [
      { file: "z_pdf/modul_ground.jpg", alt: { pl: "Moduł naziemny ground", en: "Ground module" } },
      { file: "z_pdf/modul_ground_zlacza.jpg", alt: { pl: "Złącza modułu naziemnego ground", en: "Ground module connectors" } },
      { file: "z_pdf/moduly_sky_ground.jpg", alt: { pl: "Moduł pokładowy sky i moduł naziemny ground", en: "Sky airborne module and ground module" } },
    ],
  },
};

// ------------------------------------------------------------------ Spool Case by TMFiber
export const CASE = {
  sku: "CASE-3D",
  name: "Spool Case by TMFiber",
  slug: "spool-case-tmfiber",
  grossPln: 65,
  kg: 0.15, // owner: 150 g
  specs: [
    { label: { pl: "Technologia", en: "Technology", uk: "Технологія", de: "Technologie", fr: "Technologie", it: "Tecnologia", sv: "Teknik", da: "Teknologi", nb: "Teknologi", fi: "Valmistustekniikka", zh: "工艺" }, value: { pl: "druk 3D", en: "3D printing", uk: "3D-друк", de: "3D-Druck", fr: "impression 3D", it: "stampa 3D", sv: "3D-utskrift", da: "3D-print", nb: "3D-printing", fi: "3D-tulostus", zh: "3D 打印" } },
    { label: { pl: "Kolor", en: "Colour", uk: "Колір", de: "Farbe", fr: "Couleur", it: "Colore", sv: "Färg", da: "Farve", nb: "Farge", fi: "Väri", zh: "颜色" }, value: { pl: "dowolny", en: "any", uk: "будь-який", de: "beliebig", fr: "au choix", it: "a scelta", sv: "valfri", da: "valgfri", nb: "valgfri", fi: "vapaavalintainen", zh: "任意" } },
    { label: { pl: "Kraj produkcji", en: "Country of manufacture", uk: "Країна виробництва", de: "Herstellungsland", fr: "Pays de fabrication", it: "Paese di produzione", sv: "Tillverkningsland", da: "Produktionsland", nb: "Produksjonsland", fi: "Valmistusmaa", zh: "产地" }, value: "Made in Poland" },
  ],
  text: {
    pl: { short: "Obudowa szpuli drukowana w 3D – w dowolnym kolorze, jedna cena niezależnie od wielkości. Made in Poland.", body: ["**Spool Case by TMFiber** to obudowa szpuli światłowodowej drukowana w technologii 3D.", "- Zdecydowanie wzmacnia odporność szpuli na uszkodzenia.\n- Drukowana w dowolnym kolorze: barwy maskujące mogą zapewnić zwiększony kamuflaż, a jaskrawe kolory – przeciwnie – dobrą widoczność szpuli.\n- Obudowę dobieramy do wielkości szpuli. Cena jest taka sama dla każdej wielkości.\n- Masa: 150 g.", "Na zdjęciach: przykładowa obudowa, przykłady kolorów oraz komplet obudów dla różnych długości szpul.", "Kolor i długość szpuli, do której ma pasować obudowa, prosimy podać w zapytaniu o ofertę.", "Made in Poland."] },
    en: { short: "3D-printed spool case – any colour, one price for every size. Made in Poland.", body: ["**Spool Case by TMFiber** is a 3D-printed case for fibre-optic spools.", "- Significantly increases the spool's resistance to damage.\n- Printed in any colour: camouflage colours can provide increased concealment, while bright colours do the opposite and keep the spool clearly visible.\n- The case is matched to the size of the spool. The price is the same for every size.\n- Weight: 150 g.", "Photos: an example case, colour examples and a set of cases for different spool lengths.", "Please state the colour and the spool length the case should fit in your quote request.", "Made in Poland."] },
    uk: { short: "Корпус для котушки, надрукований на 3D-принтері, – будь-якого кольору, одна ціна незалежно від розміру. Made in Poland.", body: ["**Spool Case by TMFiber** – корпус для оптоволоконної котушки, виготовлений методом 3D-друку.", "- Суттєво підвищує стійкість котушки до пошкоджень.\n- Друкується в будь-якому кольорі: маскувальні кольори можуть забезпечити кращий камуфляж, а яскраві – навпаки, добру помітність котушки.\n- Корпус підбираємо під розмір котушки. Ціна однакова для будь-якого розміру.\n- Маса: 150 г.", "На фото: приклад корпусу, приклади кольорів і комплект корпусів для котушок різної довжини.", "Колір і довжину котушки, до якої має підійти корпус, просимо вказати в запиті пропозиції.", "Made in Poland."] },
    de: { short: "3D-gedrucktes Spulengehäuse – in jeder Farbe, ein Preis für jede Größe. Made in Poland.", body: ["**Spool Case by TMFiber** ist ein 3D-gedrucktes Gehäuse für Glasfaserspulen.", "- Erhöht die Widerstandsfähigkeit der Spule gegen Beschädigungen deutlich.\n- In jeder Farbe gedruckt: Tarnfarben können für eine bessere Tarnung sorgen, leuchtende Farben dagegen für gute Sichtbarkeit der Spule.\n- Das Gehäuse wird passend zur Spulengröße gefertigt. Der Preis ist für jede Größe gleich.\n- Gewicht: 150 g.", "Auf den Fotos: ein Beispielgehäuse, Farbbeispiele und ein Satz Gehäuse für verschiedene Spulenlängen.", "Bitte geben Sie Farbe und Spulenlänge, zu der das Gehäuse passen soll, in Ihrer Angebotsanfrage an.", "Made in Poland."] },
    fr: { short: "Boîtier de bobine imprimé en 3D – dans la couleur de votre choix, un prix unique quelle que soit la taille. Made in Poland.", body: ["**Spool Case by TMFiber** est un boîtier imprimé en 3D pour bobines de fibre optique.", "- Renforce nettement la résistance de la bobine aux dommages.\n- Imprimé dans n’importe quelle couleur : les teintes de camouflage peuvent offrir une meilleure dissimulation, les couleurs vives au contraire une bonne visibilité de la bobine.\n- Le boîtier est adapté à la taille de la bobine. Le prix est identique pour toutes les tailles.\n- Poids : 150 g.", "Sur les photos : un exemple de boîtier, des exemples de couleurs et un ensemble de boîtiers pour différentes longueurs de bobine.", "Merci d’indiquer la couleur et la longueur de bobine concernée dans votre demande de devis.", "Made in Poland."] },
    it: { short: "Custodia per bobina stampata in 3D – in qualsiasi colore, un unico prezzo per ogni misura. Made in Poland.", body: ["**Spool Case by TMFiber** è una custodia stampata in 3D per bobine in fibra ottica.", "- Aumenta nettamente la resistenza della bobina ai danni.\n- Stampata in qualsiasi colore: i colori mimetici possono offrire un mimetismo maggiore, i colori vivaci al contrario una buona visibilità della bobina.\n- La custodia viene adattata alla misura della bobina. Il prezzo è lo stesso per ogni misura.\n- Peso: 150 g.", "Nelle foto: una custodia di esempio, esempi di colori e un set di custodie per bobine di diverse lunghezze.", "Indicate il colore e la lunghezza della bobina a cui deve adattarsi la custodia nella richiesta di offerta.", "Made in Poland."] },
    sv: { short: "3D-printat spolhölje – i valfri färg, samma pris oavsett storlek. Made in Poland.", body: ["**Spool Case by TMFiber** är ett 3D-printat hölje för fiberoptiska spolar.", "- Ökar spolens motståndskraft mot skador avsevärt.\n- Printas i valfri färg: kamouflagefärger kan ge bättre kamouflage, medan klara färger tvärtom gör spolen väl synlig.\n- Höljet anpassas efter spolens storlek. Priset är detsamma för alla storlekar.\n- Vikt: 150 g.", "På bilderna: ett exempelhölje, färgexempel och en uppsättning höljen för olika spollängder.", "Ange färg och den spollängd höljet ska passa i din offertförfrågan.", "Made in Poland."] },
    da: { short: "3D-printet spolehus – i valgfri farve, samme pris uanset størrelse. Made in Poland.", body: ["**Spool Case by TMFiber** er et 3D-printet hus til fiberoptiske spoler.", "- Øger spolens modstandsdygtighed over for skader markant.\n- Printes i valgfri farve: camouflagefarver kan give bedre camouflage, mens klare farver omvendt gør spolen let at se.\n- Huset tilpasses spolens størrelse. Prisen er den samme for alle størrelser.\n- Vægt: 150 g.", "På billederne: et eksempel på et hus, farveeksempler og et sæt huse til forskellige spolelængder.", "Angiv venligst farve og den spolelængde, huset skal passe til, i din tilbudsforespørgsel.", "Made in Poland."] },
    nb: { short: "3D-printet spolehus – i valgfri farge, samme pris uansett størrelse. Made in Poland.", body: ["**Spool Case by TMFiber** er et 3D-printet hus for fiberoptiske spoler.", "- Øker spolens motstandsdyktighet mot skader betydelig.\n- Printes i valgfri farge: kamuflasjefarger kan gi bedre kamuflasje, mens klare farger tvert imot gjør spolen godt synlig.\n- Huset tilpasses spolens størrelse. Prisen er den samme for alle størrelser.\n- Vekt: 150 g.", "På bildene: et eksempelhus, fargeeksempler og et sett hus for ulike spolelengder.", "Oppgi farge og hvilken spolelengde huset skal passe til, i tilbudsforespørselen.", "Made in Poland."] },
    fi: { short: "3D-tulostettu kelan kotelo – mikä tahansa väri, sama hinta koosta riippumatta. Made in Poland.", body: ["**Spool Case by TMFiber** on 3D-tulostettu kotelo valokuitukeloille.", "- Parantaa selvästi kelan kestävyyttä vaurioita vastaan.\n- Tulostetaan missä tahansa värissä: maastovärit voivat parantaa naamiointia, kirkkaat värit päinvastoin tekevät kelasta hyvin näkyvän.\n- Kotelo sovitetaan kelan kokoon. Hinta on sama kaikille ko'oille.\n- Paino: 150 g.", "Kuvissa: esimerkkikotelo, väriesimerkkejä ja kotelosarja eripituisille keloille.", "Ilmoita tarjouspyynnössä väri ja kelan pituus, johon kotelon tulee sopia.", "Made in Poland."] },
    zh: { short: "3D 打印线轴外壳——任意颜色，所有尺寸同一价格。Made in Poland.", body: ["**Spool Case by TMFiber** 是用于光纤线轴的 3D 打印外壳。", "- 显著提高线轴的抗损坏能力。\n- 可打印任意颜色，鲜艳的颜色可使线轴清晰可见。\n- 外壳与线轴尺寸匹配，所有尺寸价格相同。\n- 重量：150 g。", "图片：外壳示例、颜色示例以及适用于不同长度线轴的外壳套装。", "询价时请注明颜色以及外壳适配的线轴长度。", "Made in Poland."] },
  },
  images: [
    { file: "Examle_3DPrint_TMFiber.jpg", alt: { pl: "Spool Case by TMFiber – przykładowa obudowa w kolorze oliwkowym", en: "Spool Case by TMFiber – example case in olive green" } },
    { file: "SetColor_3DPrint_TMFiber.jpg", alt: { pl: "Obudowy Spool Case w różnych kolorach", en: "Spool Case cases in various colours" } },
    { file: "Set_3DPrint_TMFiber.jpg", alt: { pl: "Komplet obudów Spool Case dla szpul różnej długości", en: "Set of Spool Case cases for spools of different lengths" } },
  ],
};

/** Spool description with the test/storage note inserted before the last paragraph (origin line). */
export function spoolBody(locale, km) {
  const body = SPOOL_TEXT[locale](km).body;
  const i = body.lastIndexOf("\n\n");
  return `${body.slice(0, i)}\n\n${SPOOL_TEST_NOTE[locale]}${body.slice(i)}`;
}
