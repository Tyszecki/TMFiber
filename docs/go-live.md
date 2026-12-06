# Start sprzedaży – lista kontrolna

**Sprzedaż włącza się jednym przełącznikiem:** panel → *Ustawienia → Sprzedaż → „Sprzedaż włączona”*. Dopóki jest
wyłączony, klienci widzą „Zapytaj o ofertę” (formularz hurtowy) zamiast koszyka, a zamówienia są zablokowane.
Przełącznik włącz na samym końcu tej listy.

Sklep produkcyjny **sam blokuje zamówienia** (komunikat „Sklep wkrótce przyjmie zamówienia”), dopóki nie są spełnione
warunki techniczne. Ich aktualny stan widać w panelu: **/pl/admin → Pulpit → Warunki uruchomienia sprzedaży**.
Poniższa lista obejmuje także to, czego sklep nie potrafi sprawdzić sam.

## 1. Sprawdzane automatycznie (pulpit panelu)
- [ ] Dokumenty prawne zatwierdzone – *Ustawienia → Dokumenty prawne* (zaznacz dopiero po wstawieniu treści od prawnika)
- [ ] Pełne dane firmy: nazwa, adres, NIP, e-mail – *Ustawienia → Dane firmy*
- [ ] Stawki wysyłki ustawione i **odznaczone jako testowe** – *Ustawienia → Strefy i stawki wysyłki*
- [ ] Co najmniej jeden aktywny produkt z ceną – *Produkty*
- [ ] Produkcyjne klucze Stripe (`sk_live_…`) w zmiennych Vercel
- [ ] Konta bankowe PLN i EUR do faktur proforma – *Ustawienia → Konta bankowe*

## 2. Hosting, płatności, domena – przed włączeniem sprzedaży
- [ ] **Vercel: przejście z planu Hobby na Pro** (Hobby jest tylko do użytku niekomercyjnego – wystarcza, dopóki sprzedaż jest wyłączona)
- [ ] **Zapytanie do supportu Vercel** z opisem asortymentu (szpule światłowodowe, moduły do sterowania bezzałogowcami,
      klienci w UE, na Ukrainie i w krajach NATO) i potwierdzeniem, że hosting sklepu jest zgodny z ich regulaminem
- [ ] **Pisemna akceptacja Stripe** dla tego asortymentu (zapytanie do supportu Stripe przed pierwszą prawdziwą transakcją;
      bez niej Stripe może zablokować konto i wstrzymać wypłaty)
- [ ] **Domena u niezależnego rejestratora** (nie kupiona przez Vercel), z dostępem tylko dla właściciela i włączoną
      blokadą transferu – dzięki temu sklep można przenieść do innego hostingu bez utraty adresu

## 3. Prawo i księgowość
- [ ] Regulamin, polityka prywatności i polityka cookies w 10 językach – treść od prawnika (pliki w `content/legal/`)
- [ ] Wersja regulaminu wpisana w *Ustawienia → Dokumenty prawne* (zapisywana przy każdym zamówieniu)
- [ ] Zasady reklamacji i adres zwrotów (*Ustawienia → Adres zwrotów*)
- [ ] Księgowa potwierdziła: schematy VAT (krajowy, WDT dla firm z UE, eksport 0%, konsumenci z UE), stawki VAT krajów UE,
      decyzję o OSS (*Ustawienia → OSS*), kurs przeliczenia faktur w EUR
- [ ] Doradca celny / prawnik potwierdził wymogi eksportowe (Ukraina, kraje NATO spoza UE) i progi oświadczenia
      o użytkowniku końcowym (*Ustawienia → Progi weryfikacji*)
- [ ] Podmiot odpowiedzialny w UE i dane producenta (GPSR) – *Ustawienia* oraz karta każdego produktu

## 4. Produkty
- [ ] Wszystkie produkty: parametry, masa (koszt wysyłki), zawartość opakowania, ceny PLN i EUR, kod HS
- [ ] Zdjęcia, karty katalogowe, deklaracje CE, ostrzeżenia bezpieczeństwa
- [ ] Tłumaczenia nazw i opisów w 10 językach (*Produkty → Tłumaczenia*); terminy do sprawdzenia: `docs/tlumaczenia.md`
- [ ] Termin realizacji (przedsprzedaż) – *Ustawienia → Termin realizacji*

## 5. Usługi i konfiguracja (szczegóły: README, sekcja „Wdrożenie na Vercel”)
- [ ] Osobny projekt **produkcyjny** Supabase z migracjami i `seed.sql` (bez danych testowych)
- [ ] Supabase Auth: adres strony i przekierowania na domenę sklepu; własny SMTP dla e-maili z rejestracji
- [ ] Vercel: projekt, zmienne środowiskowe produkcji, domena z HTTPS, `NEXT_PUBLIC_SITE_URL` = adres domeny
- [ ] Stripe (tryb live): webhook `https://twojadomena.pl/api/stripe/webhook` z 5 zdarzeniami, *Signing secret* w Vercel;
      włączone metody płatności (karta, BLIK, Przelewy24)
- [ ] Resend: zweryfikowana domena, `EMAIL_FROM` z tej domeny, `ADMIN_NOTIFICATION_EMAIL`
- [ ] Fakturownia: `INVOICING_ENABLED=true`, domena konta i token API; integracja z KSeF w Fakturowni
- [ ] Adresy powiadomień w *Ustawienia → E-maile powiadomień*
- [ ] Konto administratora (`npm run make-admin -- email`)
- [ ] Opcjonalnie: Cloudflare Turnstile (spam w formularzach), Plausible (statystyki)

## 6. Próba generalna na produkcji
- [ ] Pulpit panelu nie pokazuje brakujących warunków
- [ ] *Ustawienia → Sprzedaż → „Sprzedaż włączona”* – koszyk i zamówienia online stają się dostępne
- [ ] Prawdziwy zakup kartą na małą kwotę → e-mail potwierdzenia, status „Opłacone”, faktura w Fakturowni
      → zwrot pieniędzy z panelu (*Zamówienie → Zwróć przez Stripe*) → status i e-mail o zwrocie
- [ ] Zamówienie firmowe przelewem → e-mail z proformą (PDF), dane konta na proformie poprawne → anulowanie w panelu
- [ ] Rejestracja konta klienta → e-mail z potwierdzeniem dociera (nie do spamu)
- [ ] Formularz hurtowy i odstąpienie od umowy → powiadomienia docierają do Ciebie
- [ ] Sklep na telefonie: strona główna, karta produktu, koszyk, zamówienie

## 7. Po starcie
- [ ] Google Search Console: dodać domenę i zgłosić `https://twojadomena.pl/sitemap.xml`
- [ ] PageSpeed Insights (https://pagespeed.web.dev/) – strona główna i karta produktu, cel ≥ 90 na telefonie
- [ ] Wymienić klucze, które kiedykolwiek trafiły poza `.env.local` / Vercel (np. były wklejone w czacie)
- [ ] Raz w tygodniu: *Zamówienia u dostawcy* (zestawienie sztuk dla dostawcy), raz dziennie: zamówienia wstrzymane do weryfikacji
