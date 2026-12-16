// Generates SKELETONS of the legal documents in content/legal/{locale}/{terms,privacy,cookies}.md.
// Only section headings and "TODO" markers – the legal text must come from a lawyer.
// Existing files are NOT overwritten (so lawyer-provided text is never lost).
// Usage: node scripts/generate-legal-skeletons.mjs
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const TODO = "TODO: treść od prawnika / content to be provided by a lawyer.";

const H = {
  pl: {
    terms: ["Postanowienia ogólne", "Definicje", "Składanie zamówień", "Ceny i płatności", "Realizacja i dostawa", "Prawo odstąpienia od umowy", "Reklamacje", "Klienci biznesowi", "Ograniczenia eksportowe", "Dane osobowe", "Postanowienia końcowe"],
    privacy: ["Administrator danych", "Zakres i cele przetwarzania", "Podstawy prawne", "Odbiorcy danych", "Przekazywanie danych poza EOG", "Okres przechowywania", "Prawa osób, których dane dotyczą", "Pliki cookies", "Kontakt"],
    cookies: ["Czym są pliki cookies", "Pliki cookies używane w sklepie", "Pamięć przeglądarki", "Statystyki", "Zarządzanie plikami cookies"],
    table: ["Nazwa", "Cel", "Czas przechowywania"],
    rows: [
      ["NEXT_LOCALE", "zapamiętanie wybranego języka", "1 rok"],
      ["sb-…-auth-token", "utrzymanie sesji po zalogowaniu (tylko zalogowani użytkownicy)", "do wylogowania"],
    ],
    storage: ["cart:v1 – zawartość koszyka", "buyer-type – wybór „Kupuję jako firma”", "clear-cart-after-order – techniczne oczyszczenie koszyka po złożeniu zamówienia (sesja)"],
    stats: "Jeśli włączono statystyki Plausible, działają one bez plików cookies.",
    stripe: "Płatności online obsługuje Stripe na własnej stronie; Stripe może używać własnych plików cookies.",
  },
  en: {
    terms: ["General provisions", "Definitions", "Placing orders", "Prices and payment", "Fulfilment and delivery", "Right of withdrawal", "Complaints", "Business customers", "Export restrictions", "Personal data", "Final provisions"],
    privacy: ["Data controller", "Scope and purposes of processing", "Legal bases", "Recipients of data", "Transfers outside the EEA", "Retention period", "Rights of data subjects", "Cookies", "Contact"],
    cookies: ["What cookies are", "Cookies used in the shop", "Browser storage", "Statistics", "Managing cookies"],
    table: ["Name", "Purpose", "Retention"],
    rows: [
      ["NEXT_LOCALE", "remembers the selected language", "1 year"],
      ["sb-…-auth-token", "keeps you signed in (signed-in users only)", "until sign-out"],
    ],
    storage: ["cart:v1 – cart contents", "buyer-type – the “buying as a business” choice", "clear-cart-after-order – technical clean-up of the cart after an order (session)"],
    stats: "If Plausible statistics are enabled, they work without cookies.",
    stripe: "Online payments are handled by Stripe on its own page; Stripe may use its own cookies.",
  },
  uk: {
    terms: ["Загальні положення", "Визначення", "Оформлення замовлень", "Ціни та оплата", "Виконання та доставка", "Право відмови від договору", "Рекламації", "Бізнес-клієнти", "Експортні обмеження", "Персональні дані", "Прикінцеві положення"],
    privacy: ["Контролер даних", "Обсяг і цілі обробки", "Правові підстави", "Одержувачі даних", "Передача даних за межі ЄЕЗ", "Строк зберігання", "Права суб'єктів даних", "Файли cookie", "Контакти"],
    cookies: ["Що таке файли cookie", "Файли cookie в магазині", "Сховище браузера", "Статистика", "Керування файлами cookie"],
    table: ["Назва", "Мета", "Строк зберігання"],
    rows: [
      ["NEXT_LOCALE", "запам'ятовування вибраної мови", "1 рік"],
      ["sb-…-auth-token", "підтримання сеансу після входу (лише для зареєстрованих користувачів)", "до виходу"],
    ],
    storage: ["cart:v1 – вміст кошика", "buyer-type – вибір «Купую як компанія»", "clear-cart-after-order – технічне очищення кошика після замовлення (сеанс)"],
    stats: "Якщо ввімкнено статистику Plausible, вона працює без файлів cookie.",
    stripe: "Онлайн-платежі обробляє Stripe на власній сторінці; Stripe може використовувати власні файли cookie.",
  },
  de: {
    terms: ["Allgemeine Bestimmungen", "Begriffsbestimmungen", "Bestellvorgang", "Preise und Zahlung", "Ausführung und Lieferung", "Widerrufsrecht", "Reklamationen", "Geschäftskunden", "Ausfuhrbeschränkungen", "Personenbezogene Daten", "Schlussbestimmungen"],
    privacy: ["Verantwortlicher", "Umfang und Zwecke der Verarbeitung", "Rechtsgrundlagen", "Empfänger der Daten", "Übermittlung außerhalb des EWR", "Speicherdauer", "Rechte der betroffenen Personen", "Cookies", "Kontakt"],
    cookies: ["Was sind Cookies", "Im Shop verwendete Cookies", "Browserspeicher", "Statistiken", "Verwaltung von Cookies"],
    table: ["Name", "Zweck", "Speicherdauer"],
    rows: [
      ["NEXT_LOCALE", "speichert die gewählte Sprache", "1 Jahr"],
      ["sb-…-auth-token", "hält Sie angemeldet (nur angemeldete Nutzer)", "bis zur Abmeldung"],
    ],
    storage: ["cart:v1 – Inhalt des Warenkorbs", "buyer-type – Auswahl „Ich kaufe als Unternehmen“", "clear-cart-after-order – technisches Leeren des Warenkorbs nach der Bestellung (Sitzung)"],
    stats: "Sofern Plausible-Statistiken aktiviert sind, funktionieren sie ohne Cookies.",
    stripe: "Online-Zahlungen wickelt Stripe auf einer eigenen Seite ab; Stripe kann eigene Cookies verwenden.",
  },
  fr: {
    terms: ["Dispositions générales", "Définitions", "Passation des commandes", "Prix et paiement", "Exécution et livraison", "Droit de rétractation", "Réclamations", "Clients professionnels", "Restrictions à l’exportation", "Données personnelles", "Dispositions finales"],
    privacy: ["Responsable du traitement", "Étendue et finalités du traitement", "Bases juridiques", "Destinataires des données", "Transferts hors de l’EEE", "Durée de conservation", "Droits des personnes concernées", "Cookies", "Contact"],
    cookies: ["Qu’est-ce qu’un cookie", "Cookies utilisés dans la boutique", "Stockage du navigateur", "Statistiques", "Gestion des cookies"],
    table: ["Nom", "Finalité", "Durée de conservation"],
    rows: [
      ["NEXT_LOCALE", "mémorise la langue choisie", "1 an"],
      ["sb-…-auth-token", "maintient la session après connexion (utilisateurs connectés uniquement)", "jusqu’à la déconnexion"],
    ],
    storage: ["cart:v1 – contenu du panier", "buyer-type – choix « J’achète en tant que professionnel »", "clear-cart-after-order – vidage technique du panier après une commande (session)"],
    stats: "Si les statistiques Plausible sont activées, elles fonctionnent sans cookies.",
    stripe: "Les paiements en ligne sont traités par Stripe sur sa propre page ; Stripe peut utiliser ses propres cookies.",
  },
  it: {
    terms: ["Disposizioni generali", "Definizioni", "Effettuazione degli ordini", "Prezzi e pagamenti", "Evasione e consegna", "Diritto di recesso", "Reclami", "Clienti aziendali", "Restrizioni all’esportazione", "Dati personali", "Disposizioni finali"],
    privacy: ["Titolare del trattamento", "Ambito e finalità del trattamento", "Basi giuridiche", "Destinatari dei dati", "Trasferimenti al di fuori del SEE", "Periodo di conservazione", "Diritti degli interessati", "Cookie", "Contatti"],
    cookies: ["Cosa sono i cookie", "Cookie utilizzati nel negozio", "Memoria del browser", "Statistiche", "Gestione dei cookie"],
    table: ["Nome", "Finalità", "Durata"],
    rows: [
      ["NEXT_LOCALE", "memorizza la lingua scelta", "1 anno"],
      ["sb-…-auth-token", "mantiene la sessione dopo l’accesso (solo utenti registrati)", "fino alla disconnessione"],
    ],
    storage: ["cart:v1 – contenuto del carrello", "buyer-type – scelta «Acquisto come azienda»", "clear-cart-after-order – svuotamento tecnico del carrello dopo l’ordine (sessione)"],
    stats: "Se sono attive le statistiche Plausible, funzionano senza cookie.",
    stripe: "I pagamenti online sono gestiti da Stripe sulla propria pagina; Stripe può utilizzare i propri cookie.",
  },
  sv: {
    terms: ["Allmänna bestämmelser", "Definitioner", "Beställning", "Priser och betalning", "Leverans och utförande", "Ångerrätt", "Reklamationer", "Företagskunder", "Exportbegränsningar", "Personuppgifter", "Slutbestämmelser"],
    privacy: ["Personuppgiftsansvarig", "Omfattning och ändamål", "Rättslig grund", "Mottagare av uppgifter", "Överföring utanför EES", "Lagringstid", "De registrerades rättigheter", "Cookies", "Kontakt"],
    cookies: ["Vad cookies är", "Cookies som används i butiken", "Webbläsarens lagring", "Statistik", "Hantering av cookies"],
    table: ["Namn", "Ändamål", "Lagringstid"],
    rows: [
      ["NEXT_LOCALE", "kommer ihåg valt språk", "1 år"],
      ["sb-…-auth-token", "håller dig inloggad (endast inloggade användare)", "tills utloggning"],
    ],
    storage: ["cart:v1 – varukorgens innehåll", "buyer-type – valet ”Jag köper som företag”", "clear-cart-after-order – teknisk tömning av varukorgen efter beställning (session)"],
    stats: "Om Plausible-statistik är aktiverad fungerar den utan cookies.",
    stripe: "Onlinebetalningar hanteras av Stripe på en egen sida; Stripe kan använda egna cookies.",
  },
  da: {
    terms: ["Generelle bestemmelser", "Definitioner", "Afgivelse af ordrer", "Priser og betaling", "Udførelse og levering", "Fortrydelsesret", "Reklamationer", "Erhvervskunder", "Eksportrestriktioner", "Personoplysninger", "Afsluttende bestemmelser"],
    privacy: ["Dataansvarlig", "Omfang og formål", "Retsgrundlag", "Modtagere af oplysninger", "Overførsel uden for EØS", "Opbevaringsperiode", "De registreredes rettigheder", "Cookies", "Kontakt"],
    cookies: ["Hvad er cookies", "Cookies i butikken", "Browserens lager", "Statistik", "Administration af cookies"],
    table: ["Navn", "Formål", "Opbevaring"],
    rows: [
      ["NEXT_LOCALE", "husker det valgte sprog", "1 år"],
      ["sb-…-auth-token", "holder dig logget ind (kun indloggede brugere)", "indtil log ud"],
    ],
    storage: ["cart:v1 – kurvens indhold", "buyer-type – valget „Jeg køber som virksomhed“", "clear-cart-after-order – teknisk tømning af kurven efter ordren (session)"],
    stats: "Hvis Plausible-statistik er aktiveret, fungerer den uden cookies.",
    stripe: "Onlinebetalinger håndteres af Stripe på en separat side; Stripe kan bruge egne cookies.",
  },
  nb: {
    terms: ["Generelle bestemmelser", "Definisjoner", "Bestilling", "Priser og betaling", "Gjennomføring og levering", "Angrerett", "Reklamasjoner", "Bedriftskunder", "Eksportrestriksjoner", "Personopplysninger", "Avsluttende bestemmelser"],
    privacy: ["Behandlingsansvarlig", "Omfang og formål", "Rettslig grunnlag", "Mottakere av opplysninger", "Overføring utenfor EØS", "Lagringstid", "De registrertes rettigheter", "Informasjonskapsler", "Kontakt"],
    cookies: ["Hva informasjonskapsler er", "Informasjonskapsler i butikken", "Nettleserens lagring", "Statistikk", "Administrere informasjonskapsler"],
    table: ["Navn", "Formål", "Lagringstid"],
    rows: [
      ["NEXT_LOCALE", "husker valgt språk", "1 år"],
      ["sb-…-auth-token", "holder deg innlogget (kun innloggede brukere)", "til utlogging"],
    ],
    storage: ["cart:v1 – innholdet i handlekurven", "buyer-type – valget «Jeg kjøper som bedrift»", "clear-cart-after-order – teknisk tømming av handlekurven etter bestilling (økt)"],
    stats: "Hvis Plausible-statistikk er aktivert, fungerer den uten informasjonskapsler.",
    stripe: "Nettbetalinger håndteres av Stripe på en egen side; Stripe kan bruke egne informasjonskapsler.",
  },
  fi: {
    terms: ["Yleiset määräykset", "Määritelmät", "Tilauksen tekeminen", "Hinnat ja maksaminen", "Toimitus", "Peruuttamisoikeus", "Reklamaatiot", "Yritysasiakkaat", "Vientirajoitukset", "Henkilötiedot", "Loppumääräykset"],
    privacy: ["Rekisterinpitäjä", "Käsittelyn laajuus ja tarkoitukset", "Oikeusperusteet", "Tietojen vastaanottajat", "Siirrot ETA-alueen ulkopuolelle", "Säilytysaika", "Rekisteröityjen oikeudet", "Evästeet", "Yhteystiedot"],
    cookies: ["Mitä evästeet ovat", "Kaupassa käytettävät evästeet", "Selaimen tallennustila", "Tilastot", "Evästeiden hallinta"],
    table: ["Nimi", "Tarkoitus", "Säilytysaika"],
    rows: [
      ["NEXT_LOCALE", "muistaa valitun kielen", "1 vuosi"],
      ["sb-…-auth-token", "pitää sinut kirjautuneena (vain kirjautuneet käyttäjät)", "uloskirjautumiseen asti"],
    ],
    storage: ["cart:v1 – ostoskorin sisältö", "buyer-type – valinta ”Ostan yrityksenä”", "clear-cart-after-order – ostoskorin tekninen tyhjennys tilauksen jälkeen (istunto)"],
    stats: "Jos Plausible-tilastot ovat käytössä, ne toimivat ilman evästeitä.",
    stripe: "Verkkomaksut käsittelee Stripe omalla sivullaan; Stripe voi käyttää omia evästeitään.",
  },
  zh: {
    terms: ["总则", "定义", "下单", "价格与付款", "履约与配送", "撤销权", "投诉", "企业客户", "出口限制", "个人数据", "最终条款"],
    privacy: ["数据控制者", "处理范围和目的", "法律依据", "数据接收方", "向欧洲经济区以外传输", "保存期限", "数据主体的权利", "Cookie", "联系方式"],
    cookies: ["什么是 Cookie", "本店使用的 Cookie", "浏览器存储", "统计", "管理 Cookie"],
    table: ["名称", "用途", "保存期限"],
    rows: [
      ["NEXT_LOCALE", "记住所选语言", "1 年"],
      ["sb-…-auth-token", "保持登录状态（仅限已登录用户）", "直至退出登录"],
    ],
    storage: ["cart:v1 – 购物车内容", "buyer-type – “我以企业身份购买”选项", "clear-cart-after-order – 下单后清空购物车的技术标记（会话）"],
    stats: "如启用 Plausible 统计，则其不使用 Cookie。",
    stripe: "在线支付由 Stripe 在单独页面上处理；Stripe 可能使用其自己的 Cookie。",
  },
};

const front = (version) => `---\nversion: ${version}\nstatus: draft\n---\n\n`;
let written = 0;
for (const [locale, h] of Object.entries(H)) {
  const dir = new URL(`../content/legal/${locale}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  const docs = {
    terms: front("draft-1") + h.terms.map((title, i) => `## ${i + 1}. ${title}\n\n${TODO}\n`).join("\n"),
    privacy: front("draft-1") + h.privacy.map((title, i) => `## ${i + 1}. ${title}\n\n${TODO}\n`).join("\n"),
    cookies:
      front("draft-1") +
      `## 1. ${h.cookies[0]}\n\n${TODO}\n\n` +
      `## 2. ${h.cookies[1]}\n\n| ${h.table.join(" | ")} |\n| --- | --- | --- |\n${h.rows.map((r) => `| \`${r[0]}\` | ${r[1]} | ${r[2]} |`).join("\n")}\n\n${h.stripe}\n\n${TODO}\n\n` +
      `## 3. ${h.cookies[2]}\n\n${h.storage.map((s) => `- \`${s.split(" – ")[0]}\` – ${s.split(" – ").slice(1).join(" – ")}`).join("\n")}\n\n` +
      `## 4. ${h.cookies[3]}\n\n${h.stats}\n\n` +
      `## 5. ${h.cookies[4]}\n\n${TODO}\n`,
  };
  for (const [name, content] of Object.entries(docs)) {
    const file = new URL(`${name}.md`, dir);
    if (existsSync(file)) continue;
    writeFileSync(file, content);
    written++;
  }
}
console.log(`Wrote ${written} legal skeleton files.`);
