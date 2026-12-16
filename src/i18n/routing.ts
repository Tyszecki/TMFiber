import { defineRouting } from "next-intl/routing";

export const locales = ["pl", "en", "uk", "de", "fr", "it", "sv", "da", "nb", "fi", "zh"] as const;
export type AppLocale = (typeof locales)[number];

/**
 * Localized URL paths. Keys are internal paths (folder names under app/[locale]);
 * values are the public, per-locale paths. Ukrainian paths are Latin transliterations
 * to keep URLs readable and ASCII-only.
 * Chinese (simplified) reuses the English paths (ASCII, recognisable to B2B buyers).
 */
export const routing = defineRouting({
  locales,
  defaultLocale: "pl",
  localePrefix: "always",
  // Browser language is only used on the first visit; afterwards the cookie wins.
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
  // hreflang links are generated per page in metadata (they know localized product slugs).
  alternateLinks: false,
  pathnames: {
    "/": "/",
    "/shop": {
      pl: "/sklep", en: "/shop", uk: "/mahazyn", de: "/shop", fr: "/boutique",
      it: "/negozio", sv: "/butik", da: "/butik", nb: "/butikk", fi: "/kauppa", zh: "/shop",
    },
    "/product/[slug]": {
      pl: "/produkt/[slug]", en: "/product/[slug]", uk: "/tovar/[slug]", de: "/produkt/[slug]",
      fr: "/produit/[slug]", it: "/prodotto/[slug]", sv: "/produkt/[slug]", da: "/produkt/[slug]",
      nb: "/produkt/[slug]", fi: "/tuote/[slug]", zh: "/product/[slug]",
    },
    "/cart": {
      pl: "/koszyk", en: "/cart", uk: "/koshyk", de: "/warenkorb", fr: "/panier",
      it: "/carrello", sv: "/varukorg", da: "/kurv", nb: "/handlekurv", fi: "/ostoskori", zh: "/cart",
    },
    "/checkout": {
      pl: "/zamowienie", en: "/checkout", uk: "/oformlennia", de: "/kasse", fr: "/commande",
      it: "/cassa", sv: "/kassa", da: "/kassen", nb: "/kassen", fi: "/kassa", zh: "/checkout",
    },
    "/checkout/success": {
      pl: "/zamowienie/sukces", en: "/checkout/success", uk: "/oformlennia/uspikh",
      de: "/kasse/erfolg", fr: "/commande/confirmation", it: "/cassa/conferma",
      sv: "/kassa/bekraftelse", da: "/kassen/bekraeftelse", nb: "/kassen/bekreftelse",
      fi: "/kassa/vahvistus", zh: "/checkout/success",
    },
    "/checkout/cancelled": {
      pl: "/zamowienie/anulowano", en: "/checkout/cancelled", uk: "/oformlennia/skasovano",
      de: "/kasse/abgebrochen", fr: "/commande/annulee", it: "/cassa/annullato",
      sv: "/kassa/avbruten", da: "/kassen/annulleret", nb: "/kassen/avbrutt",
      fi: "/kassa/peruutettu", zh: "/checkout/cancelled",
    },
    "/account": {
      pl: "/konto", en: "/account", uk: "/kabinet", de: "/konto", fr: "/compte",
      it: "/account", sv: "/konto", da: "/konto", nb: "/konto", fi: "/tili", zh: "/account",
    },
    "/account/login": {
      pl: "/konto/logowanie", en: "/account/login", uk: "/kabinet/vkhid", de: "/konto/anmelden", fr: "/compte/connexion",
      it: "/account/accesso", sv: "/konto/logga-in", da: "/konto/log-ind", nb: "/konto/logg-inn", fi: "/tili/kirjaudu", zh: "/account/login",
    },
    "/account/register": {
      pl: "/konto/rejestracja", en: "/account/register", uk: "/kabinet/reiestratsiia", de: "/konto/registrieren",
      fr: "/compte/inscription", it: "/account/registrazione", sv: "/konto/registrera", da: "/konto/opret",
      nb: "/konto/registrer", fi: "/tili/rekisteroidy", zh: "/account/register",
    },
    "/account/reset-password": {
      pl: "/konto/reset-hasla", en: "/account/reset-password", uk: "/kabinet/skydannia-parolia",
      de: "/konto/passwort-vergessen", fr: "/compte/mot-de-passe-oublie", it: "/account/recupero-password",
      sv: "/konto/glomt-losenord", da: "/konto/glemt-adgangskode", nb: "/konto/glemt-passord", fi: "/tili/salasana-unohtui", zh: "/account/reset-password",
    },
    "/account/update-password": {
      pl: "/konto/nowe-haslo", en: "/account/new-password", uk: "/kabinet/novyi-parol", de: "/konto/neues-passwort",
      fr: "/compte/nouveau-mot-de-passe", it: "/account/nuova-password", sv: "/konto/nytt-losenord",
      da: "/konto/ny-adgangskode", nb: "/konto/nytt-passord", fi: "/tili/uusi-salasana", zh: "/account/new-password",
    },
    "/account/orders/[number]": {
      pl: "/konto/zamowienia/[number]", en: "/account/orders/[number]", uk: "/kabinet/zamovlennia/[number]",
      de: "/konto/bestellungen/[number]", fr: "/compte/commandes/[number]", it: "/account/ordini/[number]",
      sv: "/konto/bestallningar/[number]", da: "/konto/ordrer/[number]", nb: "/konto/bestillinger/[number]",
      fi: "/tili/tilaukset/[number]", zh: "/account/orders/[number]",
    },
    "/account/addresses": {
      pl: "/konto/adresy", en: "/account/addresses", uk: "/kabinet/adresy", de: "/konto/adressen", fr: "/compte/adresses",
      it: "/account/indirizzi", sv: "/konto/adresser", da: "/konto/adresser", nb: "/konto/adresser", fi: "/tili/osoitteet", zh: "/account/addresses",
    },
    "/account/company": {
      pl: "/konto/dane-firmy", en: "/account/company", uk: "/kabinet/kompaniia", de: "/konto/firma", fr: "/compte/entreprise",
      it: "/account/azienda", sv: "/konto/foretag", da: "/konto/virksomhed", nb: "/konto/bedrift", fi: "/tili/yritys", zh: "/account/company",
    },
    "/account/privacy": {
      pl: "/konto/prywatnosc", en: "/account/privacy", uk: "/kabinet/konfidentsiinist", de: "/konto/datenschutz",
      fr: "/compte/confidentialite", it: "/account/privacy", sv: "/konto/integritet", da: "/konto/privatliv",
      nb: "/konto/personvern", fi: "/tili/tietosuoja", zh: "/account/privacy",
    },
    "/withdrawal": {
      pl: "/odstapienie-od-umowy", en: "/withdrawal", uk: "/vidmova-vid-dohovoru",
      de: "/widerruf", fr: "/retractation", it: "/recesso", sv: "/angerratt",
      da: "/fortrydelse", nb: "/angrerett", fi: "/peruutus", zh: "/withdrawal",
    },
    "/wholesale": {
      pl: "/hurt", en: "/wholesale", uk: "/optom", de: "/grosshandel", fr: "/vente-en-gros",
      it: "/ingrosso", sv: "/grossist", da: "/engros", nb: "/engros", fi: "/tukku", zh: "/wholesale",
    },
    "/shipping-and-payment": {
      pl: "/dostawa-i-platnosci", en: "/shipping-and-payment", uk: "/dostavka-i-oplata",
      de: "/versand-und-zahlung", fr: "/livraison-et-paiement", it: "/spedizione-e-pagamento",
      sv: "/frakt-och-betalning", da: "/levering-og-betaling", nb: "/frakt-og-betaling",
      fi: "/toimitus-ja-maksu", zh: "/shipping-and-payment",
    },
    "/returns-and-complaints": {
      pl: "/reklamacje-i-zwroty", en: "/returns-and-complaints",
      uk: "/povernennia-i-reklamatsii", de: "/rueckgabe-und-reklamation",
      fr: "/retours-et-reclamations", it: "/resi-e-reclami", sv: "/returer-och-reklamationer",
      da: "/returnering-og-reklamation", nb: "/retur-og-reklamasjon",
      fi: "/palautukset-ja-reklamaatiot", zh: "/returns-and-complaints",
    },
    "/faq": "/faq",
    "/about": {
      pl: "/o-nas", en: "/about", uk: "/pro-nas", de: "/ueber-uns", fr: "/a-propos",
      it: "/chi-siamo", sv: "/om-oss", da: "/om-os", nb: "/om-oss", fi: "/meista", zh: "/about",
    },
    "/contact": {
      pl: "/kontakt", en: "/contact", uk: "/kontakty", de: "/kontakt", fr: "/contact",
      it: "/contatti", sv: "/kontakt", da: "/kontakt", nb: "/kontakt", fi: "/yhteystiedot", zh: "/contact",
    },
    "/spool-guide": {
      pl: "/dobor-szpuli", en: "/spool-guide", uk: "/pidbir-kotushky", de: "/spulenauswahl", fr: "/choix-bobine",
      it: "/scelta-bobina", sv: "/val-av-spole", da: "/valg-af-spole", nb: "/valg-av-spole", fi: "/kelan-valinta", zh: "/spool-guide",
    },
    "/guides": {
      pl: "/poradniki", en: "/guides", uk: "/porady", de: "/ratgeber", fr: "/guides",
      it: "/guide", sv: "/guider", da: "/guides", nb: "/guider", fi: "/oppaat", zh: "/guides",
    },
    "/guides/[slug]": {
      pl: "/poradniki/[slug]", en: "/guides/[slug]", uk: "/porady/[slug]", de: "/ratgeber/[slug]",
      fr: "/guides/[slug]", it: "/guide/[slug]", sv: "/guider/[slug]", da: "/guides/[slug]",
      nb: "/guider/[slug]", fi: "/oppaat/[slug]", zh: "/guides/[slug]",
    },
    "/documents": {
      pl: "/dokumenty", en: "/documents", uk: "/dokumenty", de: "/dokumente", fr: "/documents",
      it: "/documenti", sv: "/dokument", da: "/dokumenter", nb: "/dokumenter", fi: "/asiakirjat", zh: "/documents",
    },
    "/terms": {
      pl: "/regulamin", en: "/terms", uk: "/umovy", de: "/agb", fr: "/cgv",
      it: "/termini-e-condizioni", sv: "/villkor", da: "/handelsbetingelser", nb: "/vilkar",
      fi: "/toimitusehdot", zh: "/terms",
    },
    "/privacy": {
      pl: "/polityka-prywatnosci", en: "/privacy-policy", uk: "/polityka-konfidentsiinosti",
      de: "/datenschutz", fr: "/confidentialite", it: "/privacy", sv: "/integritetspolicy",
      da: "/privatlivspolitik", nb: "/personvern", fi: "/tietosuoja", zh: "/privacy-policy",
    },
    "/cookies": "/cookies",
    "/styleguide": "/styleguide",
    // Admin panel: Polish only, same path in every locale.
    "/admin": "/admin",
    "/admin/orders": "/admin/orders",
    "/admin/orders/[id]": "/admin/orders/[id]",
    "/admin/batches": "/admin/batches",
    "/admin/batches/[id]": "/admin/batches/[id]",
    "/admin/products": "/admin/products",
    "/admin/products/[id]": "/admin/products/[id]",
    "/admin/prices": "/admin/prices",
    "/admin/rfq": "/admin/rfq",
    "/admin/withdrawals": "/admin/withdrawals",
    "/admin/customers": "/admin/customers",
    "/admin/customers/[id]": "/admin/customers/[id]",
    "/admin/settings": "/admin/settings",
    "/admin/admins": "/admin/admins",
    "/admin/analytics": "/admin/analytics",
  },
});

export type AppPathname = keyof typeof routing.pathnames;
