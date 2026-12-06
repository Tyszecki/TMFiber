import { defineRouting } from "next-intl/routing";

export const locales = ["pl", "en", "uk", "de", "fr", "it", "sv", "da", "nb", "fi"] as const;
export type AppLocale = (typeof locales)[number];

/**
 * Localized URL paths. Keys are internal paths (folder names under app/[locale]);
 * values are the public, per-locale paths. Ukrainian paths are Latin transliterations
 * to keep URLs readable and ASCII-only.
 */
export const routing = defineRouting({
  locales,
  defaultLocale: "pl",
  localePrefix: "always",
  // Browser language is only used on the first visit; afterwards the cookie wins.
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
  pathnames: {
    "/": "/",
    "/shop": {
      pl: "/sklep", en: "/shop", uk: "/mahazyn", de: "/shop", fr: "/boutique",
      it: "/negozio", sv: "/butik", da: "/butik", nb: "/butikk", fi: "/kauppa",
    },
    "/product/[slug]": {
      pl: "/produkt/[slug]", en: "/product/[slug]", uk: "/tovar/[slug]", de: "/produkt/[slug]",
      fr: "/produit/[slug]", it: "/prodotto/[slug]", sv: "/produkt/[slug]", da: "/produkt/[slug]",
      nb: "/produkt/[slug]", fi: "/tuote/[slug]",
    },
    "/cart": {
      pl: "/koszyk", en: "/cart", uk: "/koshyk", de: "/warenkorb", fr: "/panier",
      it: "/carrello", sv: "/varukorg", da: "/kurv", nb: "/handlekurv", fi: "/ostoskori",
    },
    "/checkout": {
      pl: "/zamowienie", en: "/checkout", uk: "/oformlennia", de: "/kasse", fr: "/commande",
      it: "/cassa", sv: "/kassa", da: "/kassen", nb: "/kassen", fi: "/kassa",
    },
    "/checkout/success": {
      pl: "/zamowienie/sukces", en: "/checkout/success", uk: "/oformlennia/uspikh",
      de: "/kasse/erfolg", fr: "/commande/confirmation", it: "/cassa/conferma",
      sv: "/kassa/bekraftelse", da: "/kassen/bekraeftelse", nb: "/kassen/bekreftelse",
      fi: "/kassa/vahvistus",
    },
    "/checkout/cancelled": {
      pl: "/zamowienie/anulowano", en: "/checkout/cancelled", uk: "/oformlennia/skasovano",
      de: "/kasse/abgebrochen", fr: "/commande/annulee", it: "/cassa/annullato",
      sv: "/kassa/avbruten", da: "/kassen/annulleret", nb: "/kassen/avbrutt",
      fi: "/kassa/peruutettu",
    },
    "/account": {
      pl: "/konto", en: "/account", uk: "/kabinet", de: "/konto", fr: "/compte",
      it: "/account", sv: "/konto", da: "/konto", nb: "/konto", fi: "/tili",
    },
    "/withdrawal": {
      pl: "/odstapienie-od-umowy", en: "/withdrawal", uk: "/vidmova-vid-dohovoru",
      de: "/widerruf", fr: "/retractation", it: "/recesso", sv: "/angerratt",
      da: "/fortrydelse", nb: "/angrerett", fi: "/peruutus",
    },
    "/wholesale": {
      pl: "/hurt", en: "/wholesale", uk: "/optom", de: "/grosshandel", fr: "/vente-en-gros",
      it: "/ingrosso", sv: "/grossist", da: "/engros", nb: "/engros", fi: "/tukku",
    },
    "/shipping-and-payment": {
      pl: "/dostawa-i-platnosci", en: "/shipping-and-payment", uk: "/dostavka-i-oplata",
      de: "/versand-und-zahlung", fr: "/livraison-et-paiement", it: "/spedizione-e-pagamento",
      sv: "/frakt-och-betalning", da: "/levering-og-betaling", nb: "/frakt-og-betaling",
      fi: "/toimitus-ja-maksu",
    },
    "/returns-and-complaints": {
      pl: "/reklamacje-i-zwroty", en: "/returns-and-complaints",
      uk: "/povernennia-i-reklamatsii", de: "/rueckgabe-und-reklamation",
      fr: "/retours-et-reclamations", it: "/resi-e-reclami", sv: "/returer-och-reklamationer",
      da: "/returnering-og-reklamation", nb: "/retur-og-reklamasjon",
      fi: "/palautukset-ja-reklamaatiot",
    },
    "/faq": "/faq",
    "/about": {
      pl: "/o-nas", en: "/about", uk: "/pro-nas", de: "/ueber-uns", fr: "/a-propos",
      it: "/chi-siamo", sv: "/om-oss", da: "/om-os", nb: "/om-oss", fi: "/meista",
    },
    "/contact": {
      pl: "/kontakt", en: "/contact", uk: "/kontakty", de: "/kontakt", fr: "/contact",
      it: "/contatti", sv: "/kontakt", da: "/kontakt", nb: "/kontakt", fi: "/yhteystiedot",
    },
    "/documents": {
      pl: "/dokumenty", en: "/documents", uk: "/dokumenty", de: "/dokumente", fr: "/documents",
      it: "/documenti", sv: "/dokument", da: "/dokumenter", nb: "/dokumenter", fi: "/asiakirjat",
    },
    "/terms": {
      pl: "/regulamin", en: "/terms", uk: "/umovy", de: "/agb", fr: "/cgv",
      it: "/termini-e-condizioni", sv: "/villkor", da: "/handelsbetingelser", nb: "/vilkar",
      fi: "/toimitusehdot",
    },
    "/privacy": {
      pl: "/polityka-prywatnosci", en: "/privacy-policy", uk: "/polityka-konfidentsiinosti",
      de: "/datenschutz", fr: "/confidentialite", it: "/privacy", sv: "/integritetspolicy",
      da: "/privatlivspolitik", nb: "/personvern", fi: "/tietosuoja",
    },
    "/cookies": "/cookies",
    "/styleguide": "/styleguide",
  },
});

export type AppPathname = keyof typeof routing.pathnames;
