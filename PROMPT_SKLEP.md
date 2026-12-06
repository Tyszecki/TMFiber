# Zadanie: sklep internetowy ze szpulami światłowodowymi do bezzałogowców

Zbuduj od zera kompletny, produkcyjny sklep internetowy (B2C i B2B) w Next.js, wielojęzyczny (10 języków), z płatnościami Stripe, kontami klientów i panelem administratora. Sprzedajemy szpule światłowodowe (5–50 km) i moduły komunikacyjne „sky” / „ground” do sterowania bezzałogowcami przez światłowód. Klienci: firmy i osoby prywatne w Polsce, w UE i na Ukrainie. Towar zamawiamy u dostawcy w Chinach po otrzymaniu płatności, a klient dostaje go w terminie podanym na stronie (domyślnie 3–4 tygodnie, później 2–3).

Właściciel nie jest programistą. Pisz do niego po polsku, prostym językiem, krótko. Kod, komentarze w kodzie i commity pisz po angielsku.

---

## 0. Zasady pracy (przeczytaj najpierw)

1. **Pracuj etapami** (sekcja 17). Po każdym etapie: uruchom `npm run lint`, `npm run typecheck`, testy i `npm run build`, popraw błędy, zrób commit, a potem napisz właścicielowi 3–6 zdań: co jest gotowe, jak to zobaczyć, czego od niego potrzebujesz. Przechodź do kolejnego etapu bez czekania, chyba że etap kończy się punktem kontrolnym (oznaczonym ⏸).
2. **Sprawdzaj aktualną dokumentację**, zanim użyjesz API: Next.js (App Router), next-intl, @supabase/ssr, Stripe (Checkout Sessions, webhooks, wersja API), Resend, React Email, Fakturownia API, VIES REST API. Nie polegaj na pamięci; sprawdź wersje pakietów w npm i używaj najnowszych stabilnych.
3. **Nie wymyślaj danych.** Parametry techniczne produktów, ceny, dane firmy, treść regulaminu i polityki prywatności oraz stawki wysyłki oznacz jako `TODO` i wypisz w `docs/TODO-wlasciciel.md`. Jedyne dane, które znamy, są w sekcji 16.
4. **Sekrety:** nigdy nie proś o wklejenie kluczy do czatu. Utwórz `.env.example` z opisem każdej zmiennej (skąd ją wziąć) i poproś właściciela, żeby sam skopiował go jako `.env.local` i wpisał klucze w edytorze. Nigdy nie loguj sekretów i nie commituj `.env.local`.
5. **Zapytaj przed:** utworzeniem zdalnego repozytorium, każdą płatną akcją, usunięciem plików spoza projektu, wdrożeniem na Vercel, operacjami na produkcyjnej bazie.
6. **Każdy tekst w interfejsie** idzie przez system tłumaczeń (sekcja 11). Zero zahardkodowanych napisów w komponentach.
7. Zmiany w bazie wyłącznie jako pliki migracji SQL w `supabase/migrations/`.
8. Na początku utwórz `CLAUDE.md` z: opisem projektu, stosem, komendami, konwencjami i zasadami z tej sekcji, żeby kolejne sesje miały kontekst.

---

## 1. Stos technologiczny

- **Next.js** (najnowsza stabilna, App Router, Server Components, Server Actions), **TypeScript** w trybie strict, **npm**.
- **Tailwind CSS** (najnowsza) z tokenami z sekcji 2; komponenty dostępności oparte na **Radix UI** (możesz użyć shadcn/ui, ale całkowicie przestylowanych tokenami). Ikony: **lucide-react**, grubość linii 1.5.
- **next-intl**: routing z prefiksem języka, zlokalizowane ścieżki (`pathnames`).
- **Supabase**: Postgres, Auth (e-mail + hasło, magic link), Storage, Row Level Security na każdej tabeli. Klient przez `@supabase/ssr`. Typy generowane z bazy (`supabase gen types`).
- **Stripe**: Checkout Sessions (strona płatności Stripe), dynamiczne metody płatności (karty, BLIK, Przelewy24, Apple Pay, Google Pay, SEPA i inne włączone w panelu Stripe), webhooki.
- **Resend** + **React Email**: e-maile transakcyjne w 10 językach.
- **@react-pdf/renderer**: faktura proforma PDF dla przelewu tradycyjnego.
- **Fakturownia** (API) jako domyślny dostawca faktur przez adapter `InvoiceProvider` (łatwo podmienić na inFakt). Wysyłkę do KSeF realizuje Fakturownia; my tylko tworzymy fakturę przez API. Włączane flagą `INVOICING_ENABLED`.
- **Zod** + **React Hook Form** do walidacji (wspólne schematy klient/serwer).
- **Vitest** (testy jednostkowe), **Playwright** (testy end-to-end), **@axe-core/playwright** (dostępność).
- Opcjonalnie: **Cloudflare Turnstile** (antyspam w formularzach), **Plausible** (statystyki bez cookies). Oba włączane zmiennymi środowiskowymi; bez nich wszystko działa.
- Hosting: **Vercel** (plan Pro). Region bazy Supabase: Frankfurt.

---

## 2. Wygląd: styl „Taktyczny”

Profesjonalny, przemysłowo-obronny, rzeczowy. Ma wyglądać jak katalog sprzętu dla producentów dronów i jednostek, nie jak sklep z gadżetami. **Bez** kamuflażu, broni, wybuchów, czaszek, celowników i agresywnych haseł.

### Fonty (przez `next/font/google`, subsety: `latin`, `latin-ext`, `cyrillic`)

| Rola | Font | Grubości | Użycie |
| --- | --- | --- | --- |
| Nagłówki, nazwy produktów, przyciski główne | **Oswald** | 500, 600 | wersaliki, `letter-spacing: 0.02–0.06em` |
| Tekst, formularze, nawigacja | **IBM Plex Sans** | 400, 500, 600 | tekst 16 px, interlinia 1.6 |
| Specyfikacje, ceny, SKU, numery zamówień, etykiety techniczne | **IBM Plex Mono** | 400, 500 | `font-variant-numeric: tabular-nums` |

Skala nagłówków: h1 48–56 px desktop / 32–36 px mobile, h2 32/26, h3 22/20, h4 18/18. Maksymalna szerokość tekstu ciągłego: 72ch.

### Kolory (tokeny CSS + motyw Tailwind)

| Token | Hex | Użycie |
| --- | --- | --- |
| `graphite-950` | `#14171A` | stopka, najciemniejsze sekcje |
| `graphite-900` | `#1E2224` | tło główne strony |
| `graphite-800` | `#2B3033` | karty, panele, tabele specyfikacji |
| `graphite-700` | `#3A4044` | obramowania na ciemnym tle |
| `olive-600` | `#4B5320` | obramowania akcentowe, aktywne zakładki, wyróżnione karty |
| `olive-500` | `#5E6A2B` | hover obramowań akcentowych |
| `olive-300` | `#A3AD72` | drobne akcenty, ikony statusu „na stanie” |
| `sand-400` | `#C8B27A` | główny przycisk (CTA), linki, fokus |
| `sand-300` | `#D9C89D` | hover głównego przycisku |
| `bone-100` | `#E9E4D6` | tekst główny na ciemnym tle |
| `bone-300` | `#B9B29C` | tekst drugorzędny na ciemnym tle |
| `paper-50` | `#F4F1EA` | jasne tło stron dokumentów (regulamin, polityka) i e-maili |
| `ink-900` | `#1E2224` | tekst na jasnym tle i na przycisku `sand-400` |
| `success` | `#6E9A45` | potwierdzenia |
| `warning` | `#C99A2E` | ostrzeżenia, przedsprzedaż |
| `danger` | `#C0533A` | błędy |
| `info` | `#5B8799` | informacje |

Sprawdź kontrast wszystkich par tekst/tło (WCAG AA, 4.5:1 dla tekstu); jeśli któraś para nie przechodzi, przyciemnij lub rozjaśnij odcień i zapisz zmianę w `docs/design.md`.

### Zasady komponentów

- Strona domyślnie ciemna (`graphite-900`). Strony prawne i dokumenty na jasnym `paper-50` z tekstem `ink-900` dla czytelności. E-maile jasne.
- Zaokrąglenia 4 px, obramowania 1 px (`graphite-700`, akcent `olive-600`). Bez gradientów i cieni; głębię daje różnica odcieni grafitu.
- **Przycisk główny:** tło `sand-400`, tekst `ink-900`, Oswald 600 wersaliki, hover `sand-300`. **Przycisk drugorzędny:** obramowanie `bone-300`, tekst `bone-100`. Jeden przycisk główny na widok.
- **Etykiety techniczne** w IBM Plex Mono, małe (12 px), wersaliki, kolor `bone-300`, np. `SPEC // 01`, `SKU SP-25K`, `LOT —`. Używaj oszczędnie jako motywu.
- **Tabela specyfikacji:** dwie kolumny, nazwa parametru Plex Sans `bone-300`, wartość Plex Mono `bone-100`, wiersze oddzielone linią `graphite-700`.
- **Odznaki:** „Na stanie” (`olive-300`), „Przedsprzedaż” (`warning`), „Dla firm” (`sand-400` obramowanie).
- Delikatny motyw siatki technicznej (linie `graphite-800` co 24 px) tylko w tle sekcji hero.
- Fokus klawiatury: obrys 2 px `sand-400` z odstępem 2 px. Respektuj `prefers-reduced-motion`. Animacje krótkie (150–200 ms), bez paralaksy.
- Zdjęcia produktów: placeholder SVG (neutralna sylwetka szpuli, cylinder z wałkiem) do czasu wgrania zdjęć przez właściciela.
- Stwórz stronę `/styleguide` (dostępną tylko w trybie deweloperskim) z typografią, kolorami, przyciskami, polami formularzy, odznakami, kartą produktu i tabelą specyfikacji.

### Ton tekstów

Rzeczowy, techniczny, uprzejmy. Bez wykrzykników, bez marketingowego nadęcia, bez słów „bojowy”, „kamikaze”, „zabójczy”. W polskim interfejsie preferuj formy bezosobowe („Dodano do koszyka”, „Wybierz długość”); w e-mailach forma „Państwo”. Opisy produktów wyłącznie na podstawie danych z panelu admina.

---

## 3. Mapa strony

Ścieżki poniżej są polskie; dla pozostałych języków ustaw zlokalizowane odpowiedniki w `pathnames`.

| Ścieżka (pl) | Zawartość |
| --- | --- |
| `/` | Hero (nagłówek, podtytuł, CTA „Zobacz szpule”, drugi przycisk „Zapytanie hurtowe”), pasek zalet (termin dostawy z ustawień, faktura VAT, wysyłka UE i Ukraina, pomoc w doborze), wybór długości szpuli (kafelki 5–50 km), sekcja „Jak realizujemy zamówienie” (3 kroki), sekcja dla firm i instytucji, FAQ, kontakt |
| `/sklep` | Katalog: filtry (typ: szpula / moduł / zestaw; długość; dostępność), sortowanie, karty produktów |
| `/produkt/[slug]` | Galeria, nazwa, wybór wariantu długości, cena (brutto dla konsumenta, przełącznik „Kupuję jako firma” pokazuje netto), tabela cen hurtowych, ilość, dostępność i szacowana data wysyłki, przyciski „Dodaj do koszyka” i „Kup teraz”, specyfikacja, zawartość opakowania, dokumenty do pobrania (karta katalogowa, deklaracja CE), blok bezpieczeństwa produktu (GPSR), produkty powiązane |
| `/koszyk` | Koszyk z przeliczeniem cen, progów ilościowych i informacją o terminie |
| `/zamowienie` | Checkout (sekcja 6) |
| `/zamowienie/sukces`, `/zamowienie/anulowano` | Potwierdzenie lub powrót z płatności |
| `/konto/...` | Logowanie, rejestracja, reset hasła, zamówienia (lista i szczegóły ze statusem, numerem przesyłki, fakturą, przyciskiem odstąpienia), adresy, dane firmy, eksport danych i wniosek o usunięcie konta |
| `/odstapienie-od-umowy` | Publiczna funkcja odstąpienia od umowy (sekcja 8) |
| `/hurt` | Formularz zapytania ofertowego dla firm i instytucji |
| `/dostawa-i-platnosci`, `/reklamacje-i-zwroty`, `/faq`, `/o-nas`, `/kontakt`, `/dokumenty` | Strony informacyjne |
| `/regulamin`, `/polityka-prywatnosci`, `/cookies` | Dokumenty prawne (sekcja 13) |
| `/admin/...` | Panel administratora (sekcja 10) |

Nagłówek: logo (tekstowe z nazwy marki), menu (Sklep, Dla firm, Dostawa, Kontakt), przełącznik języka, ikona konta („Zaloguj się” / „Moje konto”), koszyk z licznikiem. Stopka: dane firmy, linki do stron informacyjnych i prawnych, **widoczny link „Odstąp od umowy”**, metody płatności, kraje wysyłki.

---

## 4. Model danych (Supabase)

Utwórz migracje dla poniższych tabel (nazwy i typy możesz doprecyzować, zachowaj sens). Kwoty zawsze w groszach/centach jako `integer`. Wszystkie tabele z RLS.

- `profiles`: `id` (= auth.users.id), `role` (`customer` | `admin`), `full_name`, `phone`, `preferred_locale`, `customer_type` (`consumer` | `business`), `company_name`, `vat_id`, `vat_id_verified_at`, znaczniki czasu.
- `addresses`: `user_id`, `kind` (`billing` | `shipping`), imię i nazwisko / firma, ulica, kod, miasto, region, `country_code`, telefon.
- `products`: `sku`, `type` (`spool` | `module` | `kit` | `accessory`), `status` (`draft` | `active` | `archived`), `length_km`, `weight_kg`, `dimensions_mm`, `specs` (jsonb: lista par klucz–wartość), `gpsr` (jsonb: producent nazwa/adres/kontakt, osoba odpowiedzialna w UE, identyfikator modelu, ostrzeżenia per język), `stock_qty`, `allow_preorder`, `lead_time_override_days` (min/max, opcjonalne), `hs_code`, `sort_order`.
- `product_translations`: `product_id`, `locale`, `name`, `slug`, `short_description`, `description_md`, `in_the_box`, `seo_title`, `seo_description`; unikalność (`product_id`, `locale`) i (`locale`, `slug`).
- `product_images`: `product_id`, `storage_path`, `alt` (jsonb per język), `position`.
- `product_documents`: `product_id`, `kind` (`datasheet` | `ce_declaration` | `manual`), `locale`, `storage_path`.
- `product_prices`: `product_id`, `currency` (`PLN` | `EUR`), `min_qty`, `unit_net` (integer), `compare_at_net` (opcjonalna cena przed obniżką).
- `price_history`: `product_id`, `currency`, `unit_net`, `valid_from` (do wyliczenia najniższej ceny z 30 dni przy obniżkach).
- `orders`: `number` (czytelny, np. `ZS-2026-000123`, z sekwencji), `user_id` (nullable dla gości), `email`, `locale`, `customer_type`, `company_name`, `vat_id`, `vat_id_valid`, `vies_request_id`, `billing_address`, `shipping_address` (jsonb), `shipping_country`, `currency`, `subtotal_net`, `shipping_net`, `vat_total`, `total_gross`, `vat_scheme` (`domestic` | `eu_consumer_pl_vat` | `eu_consumer_oss` | `eu_reverse_charge` | `export_zero`), `payment_method` (`stripe` | `bank_transfer`), `payment_status`, `status` (sekcja 9), `estimated_ship_from`, `estimated_ship_to`, `stripe_checkout_session_id`, `stripe_payment_intent_id`, `carrier`, `tracking_number`, `tracking_url`, `invoice_number`, `invoice_url`, `end_user_statement` (jsonb), `terms_version`, `consents` (jsonb z treścią i czasem zgód), `flags` (jsonb, powody wstrzymania), `admin_notes`, `paid_at`, `shipped_at`, `delivered_at`.
- `order_items`: `order_id`, `product_id`, `sku`, `name_snapshot`, `qty`, `unit_net`, `vat_rate`, `line_net`, `line_vat`, `line_gross`.
- `order_status_history`: `order_id`, `from_status`, `to_status`, `note`, `actor_id`, `customer_notified`, `created_at`.
- `supplier_batches` + `supplier_batch_items`: tygodniowe zamówienia zbiorcze u dostawcy (numer, status, notatki, pozycje powiązane z `order_items`).
- `rfq_requests`: firma, osoba, e-mail, telefon, kraj, `vat_id`, pozycje (jsonb), deklarowany użytkownik końcowy i zastosowanie, wiadomość, `locale`, `status` (`new` | `quoted` | `won` | `lost`).
- `withdrawals`: `order_id`, `email`, pozycje (jsonb), `submitted_at`, `confirmation_sent_at`, `status` (`received` | `goods_received` | `refunded` | `rejected`), notatka.
- `stripe_events`: identyfikatory przetworzonych zdarzeń (idempotencja webhooka).
- `audit_log`: kto, co, kiedy w panelu admina.
- `settings` (klucz → jsonb): dane firmy, konto bankowe do proformy, termin realizacji (`lead_time_days`: min, max; domyślnie 21–28), stawki wysyłki per strefa, lista dozwolonych krajów, stawki VAT, `oss_enabled`, próg kwotowy wymagający oświadczenia użytkownika końcowego, `legal_docs_approved`, adresy e-mail powiadomień.

Storage: `product-images` (publiczny odczyt), `product-documents` (publiczny odczyt), `invoices` i `proformas` (prywatne, linki podpisane).

RLS: publiczny odczyt tylko aktywnych produktów i ich tłumaczeń, zdjęć, dokumentów i cen; klient czyta wyłącznie własne profile, adresy i zamówienia; admin (funkcja `is_admin()`) ma pełny dostęp; webhooki i zadania serwerowe używają klucza service role wyłącznie po stronie serwera. Napisz testy RLS.

---

## 5. Ceny, VAT i wysyłka

- Ceny przechowujemy **netto** w PLN i EUR z progami ilościowymi (`min_qty`). Cena jednostkowa zależy od łącznej ilości danego produktu w koszyku.
- **Waluta:** PLN, gdy kraj dostawy to Polska; EUR dla pozostałych krajów (także Ukraina). Zanim klient poda adres: `pl` → PLN, inne języki → EUR.
- **Reguły VAT** (czysta funkcja `determineVatScheme()` w `lib/tax`, w pełni przetestowana):
  1. Dostawa do Polski: 23% (konsument i firma).
  2. Konsument w innym kraju UE: gdy `oss_enabled = false` → polski VAT 23%; gdy `true` → stawka podstawowa kraju klienta z tabeli w `settings`.
  3. Firma w innym kraju UE z numerem VAT ważnym w VIES → 0%, odwrotne obciążenie (na fakturze adnotacja „reverse charge”). Nieważny numer → traktuj jak konsumenta i ustaw flagę do weryfikacji.
  4. Ukraina (eksport poza UE): 0%, zarówno konsument, jak i firma.
  - Tabelę stawek podstawowych VAT krajów UE zasil z oficjalnego źródła Komisji Europejskiej (sprawdź aktualne stawki) i pokaż w panelu z adnotacją „do weryfikacji z księgową”.
- **Wyświetlanie:** konsument widzi ceny brutto z dopiskiem „zawiera VAT X%”; po włączeniu „Kupuję jako firma” ceny netto + VAT. Przy cenie przed obniżką pokazuj najniższą cenę z 30 dni.
- **Wysyłka:** strefy `PL`, `EU1`, `EU2`, `UA`, koszt wg wagi łącznej (progi wagowe) i opcjonalny próg darmowej dostawy. Wszystkie stawki w `settings` jako `TODO`; w trybie deweloperskim seed z wartościami testowymi wyraźnie oznaczonymi jako testowe.
- **Termin:** szacowana data wysyłki = dzisiaj + `lead_time_days` (lub nadpisanie w produkcie). Produkt na stanie: „Wysyłka w 1–3 dni robocze”. Przedsprzedaż: „Wysyłka szacowana: DD.MM–DD.MM”. Data zapisywana w zamówieniu.
- Zaokrąglanie: połowa w górę, per pozycja; suma zamówienia = suma pozycji + wysyłka. Testy jednostkowe dla wszystkich ścieżek.

---

## 6. Koszyk i składanie zamówienia

- Koszyk w `localStorage` (gość) i synchronizowany z kontem po zalogowaniu. **Serwer zawsze przelicza** ceny, dostępność, VAT i wysyłkę z bazy; nie ufa danym z przeglądarki.
- „Kup teraz” na karcie produktu przenosi do checkoutu z tym produktem.
- **Checkout** (jedna strona z sekcjami, działa jako gość lub po zalogowaniu; po zakupie gościa propozycja założenia konta):
  1. Typ klienta: osoba prywatna / firma lub instytucja.
  2. Kontakt: e-mail, telefon.
  3. Dane do faktury: dla firmy nazwa, NIP lub numer VAT-UE (weryfikacja w VIES przez oficjalne REST API, z obsługą niedostępności VIES: wtedy zamówienie trafia do weryfikacji ręcznej), adres.
  4. Adres dostawy (domyślnie jak do faktury). Lista krajów **wyłącznie** z `settings.allowed_countries` (UE-27 + Ukraina); Rosja i Białoruś zablokowane na stałe w kodzie. Adres na Ukrainie w obwodach: krymskim, donieckim, ługańskim, zaporoskim, chersońskim lub w Sewastopolu → flaga do weryfikacji ręcznej.
  5. Metoda dostawy i koszt.
  6. Metoda płatności: Stripe (wszyscy) albo przelew tradycyjny z proformą (tylko firmy).
  7. Zgody: akceptacja regulaminu i polityki prywatności (wymagane, zapisz wersję i czas), oświadczenie o braku reeksportu do Rosji i Białorusi (wymagane dla wszystkich), dla firm oświadczenie o zakupie w ramach działalności. Gdy wartość zamówienia firmy przekracza próg z `settings`, wymagane pola oświadczenia użytkownika końcowego (nazwa, kraj, deklarowane zastosowanie).
  8. Podsumowanie z terminem wysyłki i przycisk **„Zamawiam z obowiązkiem zapłaty”** (przetłumaczony odpowiednikiem w każdym języku).
- Złożenie zamówienia (Server Action): walidacja Zod → zapis `orders` ze statusem `awaiting_payment` → dla Stripe utworzenie Checkout Session (kwoty w walucie zamówienia, `metadata.order_id`, `customer_email`, `locale` Stripe zgodny z językiem strony, jeśli Stripe go obsługuje, w przeciwnym razie `auto`; `success_url` i `cancel_url` zlokalizowane) → przekierowanie. Dla przelewu: generowanie proformy PDF, e-mail z danymi do przelewu i terminem płatności 7 dni.

---

## 7. Płatności i webhooki

- Endpoint `/api/stripe/webhook`: weryfikacja podpisu, idempotencja przez `stripe_events`. Obsłuż co najmniej: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`. Sprawdź w dokumentacji Stripe, czy lista jest kompletna dla metod BLIK i Przelewy24.
- Po opłaceniu: `payment_status = paid`, status `paid` albo `verification_hold`, jeśli zamówienie ma flagi (sekcja 9). E-mail do klienta i powiadomienie do admina.
- Faktura: jeśli `INVOICING_ENABLED`, po opłaceniu (lub po zwolnieniu z weryfikacji) utwórz fakturę przez `InvoiceProvider` z prawidłowym schematem VAT; zapisz numer i link. Błąd faktury nie blokuje zamówienia: zapisz w logu i pokaż w panelu do ponowienia.
- Zwroty pieniędzy: z panelu admina przez Stripe Refunds API (pełne i częściowe); przelewy tradycyjne oznaczane ręcznie.
- **Blokada startu (go-live guard):** w produkcji checkout jest wyłączony z komunikatem „Sklep wkrótce przyjmie zamówienia”, dopóki: `settings.legal_docs_approved = true`, dane firmy są uzupełnione, stawki wysyłki są ustawione, istnieje co najmniej jeden aktywny produkt z ceną, a klucze Stripe są produkcyjne. Panel admina pokazuje listę brakujących warunków.

---

## 8. Odstąpienie od umowy (dyrektywa UE 2023/2673)

- Stały, wyraźny link „Odstąp od umowy” w stopce każdej strony, w e-mailach i w szczegółach zamówienia na koncie.
- Strona `/odstapienie-od-umowy` bez logowania: numer zamówienia + e-mail → lista pozycji → wybór pozycji → **krok 2: potwierdzenie** przyciskiem „Potwierdzam odstąpienie od umowy” → zapis z dokładnym czasem → e-mail z potwierdzeniem (treść oświadczenia, data i godzina, dalsze kroki i adres zwrotu).
- Dostępne dla konsumentów i firm na prawach konsumenta przez 14 dni od dostawy (a przed dostawą zawsze). Po terminie czytelny komunikat z możliwością kontaktu.
- Panel admina: lista odstąpień, zmiana statusu, zwrot pieniędzy.

---

## 9. Statusy zamówienia

`awaiting_payment` → `paid` → (`verification_hold` → `paid`) → `ordered_from_supplier` → `in_transit_from_supplier` → `customs` → `ready_to_ship` → `shipped` → `delivered`; oraz `cancelled`, `withdrawn`, `refunded`.

Każda zmiana zapisuje się w `order_status_history` i (domyślnie) wysyła klientowi e-mail w jego języku. Klient na koncie widzi oś czasu statusów z datami.

**Flagi weryfikacji** (`flags`, ustawiane automatycznie, admin decyduje): numer VAT nieważny lub VIES niedostępny; zamówienie firmy powyżej progu bez oświadczenia użytkownika końcowego; kraj dostawy inny niż kraj firmy; adres na Ukrainie w obwodach z sekcji 6; ilość powyżej progu z `settings` od nowego klienta. Zamówienie z flagą po opłaceniu przechodzi w `verification_hold`, a admin dostaje e-mail.

---

## 10. Panel administratora (`/admin`, tylko rola `admin`)

- **Pulpit:** nowe opłacone zamówienia, zamówienia wstrzymane do weryfikacji, pozycje do zamówienia u dostawcy (suma sztuk per SKU), zapytania hurtowe, odstąpienia, lista warunków go-live.
- **Zamówienia:** filtry po statusie, kraju, typie klienta; szczegóły z danymi, pozycjami, flagami, historią; zmiana statusu z opcją powiadomienia; wpisanie przewoźnika i numeru przesyłki; notatki; zwrot Stripe; ponowienie faktury; pobranie proformy.
- **Zamówienie zbiorcze u dostawcy:** zaznacz opłacone zamówienia → utwórz partię → eksport CSV i PDF (SKU, łączna ilość, uwagi) → masowa zmiana statusu z e-mailami.
- **Produkty:** dodawanie i edycja z zakładkami per język (nazwa, slug, opisy, SEO), warianty długości jako osobne produkty z SKU, ceny PLN/EUR z progami, cena przed obniżką, zdjęcia (wgrywanie, kolejność, opisy alt per język), dokumenty, specyfikacja (edytowalna lista parametrów), pola GPSR, stan magazynu, przedsprzedaż, termin.
- **Zapytania hurtowe:** lista, statusy, odpowiedź e-mailem.
- **Odstąpienia:** lista i obsługa.
- **Klienci:** lista, szczegóły, zamówienia.
- **Ustawienia:** wszystkie klucze z `settings` w formularzach (dane firmy, konto bankowe, termin realizacji, strefy i stawki wysyłki, kraje, VAT, OSS, progi, e-maile powiadomień, `legal_docs_approved`).
- Każda akcja zapisuje się w `audit_log`.
- Pierwszego admina nadaj skryptem `npm run make-admin -- email@domena` (opisz w README).

---

## 11. Języki

- Języki: `pl` (domyślny), `en`, `uk` (ukraiński), `de`, `fr`, `it`, `sv`, `da`, `nb` (norweski bokmål), `fi`.
- Teksty interfejsu w `messages/{locale}.json`. Przetłumacz wszystko naturalnie i poprawnie (terminologia techniczna światłowodów i e-commerce w danym języku), nie dosłownie. W `docs/tlumaczenia.md` wypisz terminy, które warto dać do sprawdzenia native speakerowi.
- Formatowanie liczb, walut i dat przez `Intl` zgodnie z językiem.
- Przełącznik języka zachowuje bieżącą stronę (także produkt, przez slug w danym języku).
- `hreflang` i `x-default`, zlokalizowane metadane, sitemap dla wszystkich języków.
- Wykrywanie języka przeglądarki tylko przy pierwszej wizycie, z zapamiętaniem wyboru użytkownika.

---

## 12. E-maile (Resend + React Email, jasny motyw, 10 języków)

Potwierdzenie złożenia zamówienia (z proformą dla przelewu), potwierdzenie płatności, wstrzymanie do weryfikacji (neutralna treść dla klienta), każda zmiana statusu, wysyłka z numerem i linkiem śledzenia, potwierdzenie odstąpienia, potwierdzenie zapytania hurtowego, powiadomienia dla admina (nowe zamówienie, weryfikacja, zapytanie, odstąpienie). Każdy e-mail ma dane firmy w stopce i link „Odstąp od umowy” tam, gdzie dotyczy. Dodaj podgląd e-maili w trybie deweloperskim. W README opisz, jak ustawić w Supabase własny serwer SMTP przez Resend, żeby e-maile logowania szły z domeny sklepu.

---

## 13. Wymogi prawne i bezpieczeństwo

- **Dokumenty prawne** (`content/legal/{locale}/*.md`): wygeneruj wyłącznie **szkielet** regulaminu, polityki prywatności i polityki cookies z nagłówkami sekcji i oznaczeniami `TODO: treść od prawnika`. Nie pisz treści prawnej. Na stronach dokumentów w wersji szkicowej pokazuj baner „Wersja robocza” poza produkcją. Regulamin ma numer wersji zapisywany przy zamówieniu.
- **Karta produktu:** blok GPSR z danymi producenta, osoby odpowiedzialnej w UE (importer z `settings`), identyfikatorem produktu i ostrzeżeniami w języku strony.
- **Cookies:** tylko niezbędne. Jeśli włączone Plausible, działa bez cookies i bez banera. Strona `/cookies` wyjaśnia, jakie pliki są używane.
- **RODO:** na koncie eksport danych (JSON) i wniosek o usunięcie konta (anonimizacja z zachowaniem danych wymaganych do rozliczeń podatkowych).
- **Bezpieczeństwo:** walidacja Zod na serwerze, nagłówki bezpieczeństwa (CSP, HSTS, X-Frame-Options, Referrer-Policy), ograniczenie liczby prób w logowaniu, formularzu hurtowym i odstąpieniu (Turnstile, jeśli skonfigurowany, oraz limit zapisów w bazie), brak ujawniania, czy e-mail istnieje, w formularzach publicznych.
- **Dostępność:** WCAG 2.1 AA, poprawne etykiety formularzy, nawigacja klawiaturą, testy axe dla stron kluczowych.

---

## 14. SEO i wydajność

Metadane i Open Graph per język, dane strukturalne JSON-LD (`Product` z `Offer`, dostępność `InStock` albo `PreOrder`; `Organization`; `BreadcrumbList`; `FAQPage`), `sitemap.xml`, `robots.txt` (blokada `/admin`, `/konto`, `/zamowienie`). Obrazy przez `next/image`, statyczne generowanie stron produktów z rewalidacją po zmianie w panelu. Cel: Lighthouse ≥ 90 we wszystkich kategoriach na stronie głównej i karcie produktu (mobile).

---

## 15. Zmienne środowiskowe (`.env.example` z opisem źródła każdej)

`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`, `INVOICING_ENABLED`, `FAKTUROWNIA_DOMAIN`, `FAKTUROWNIA_API_TOKEN`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`. Dodaj inne, jeśli będą potrzebne, z opisem.

---

## 16. Dane startowe (seed)

Znane fakty: dostawca oferuje szpule 5, 10, 15, 20, 25, 30, 35, 40 i 50 km; najpopularniejsze 25, 30 i 35 km; włókno deklarowane jako G.657.A2 (do potwierdzenia kartą techniczną); istnieją moduły „sky” (na drona) i „ground” (stacja naziemna). Przykładowa etykieta: szpula 25,8 km, wymiary 147 × 276 mm, masa 2,50 kg — **nie** przypisuj tych wartości do produktów, wpisz je tylko jako komentarz w `docs/TODO-wlasciciel.md`.

Seed (wszystkie produkty jako `draft`, bez cen produkcyjnych):

| SKU | Produkt |
| --- | --- |
| `SP-05K` … `SP-50K` | Szpula światłowodowa 5, 10, 15, 20, 25, 30, 35, 40, 50 km (9 produktów) |
| `MOD-SKY` | Moduł pokładowy (sky) |
| `MOD-GND` | Moduł naziemny (ground) |
| `KIT-25K`, `KIT-30K`, `KIT-35K` | Zestaw: szpula + moduł sky + moduł ground |

Nazwy i krótkie opisy przetłumacz na wszystkie języki; parametry techniczne zostaw puste z `TODO`. Osobny seed deweloperski (`supabase/seed.dev.sql`) z cenami i stawkami wysyłki oznaczonymi jako testowe, żeby dało się przetestować zakup.

Dane właściciela (do uzupełnienia; jeśli puste, użyj `TODO` i pokaż w liście go-live):

- Nazwa marki: `TMfiber` (roboczo `MARKA`)
- Domena: `TMfiber.com`
- Firma, adres, NIP, e-mail, telefon: `TODO`
- Konto bankowe do proformy (PLN, EUR): `TODO`
- Termin realizacji na start: 21–28 dni
- Kraje wysyłki: 27 krajów UE + Ukraina

---

## 17. Etapy

1. **Fundamenty.** `CLAUDE.md`, inicjalizacja projektu i git, Tailwind z tokenami, fonty, układ (nagłówek, stopka, przełącznik języka), routing next-intl dla 10 języków, `/styleguide`, strona główna z treścią statyczną. ⏸ Pokaż właścicielowi, jak uruchomić stronę lokalnie, i poproś o akceptację wyglądu.
2. **Baza i katalog.** Instrukcja dla właściciela: `npx supabase login` i połączenie z projektem. Migracje, RLS, testy RLS, seed, typy. Katalog, karta produktu, ceny, dostępność, terminy.
3. **Koszyk, checkout, płatności.** Logika cen/VAT/wysyłki z testami, VIES, checkout, Stripe, webhook (lokalnie przez Stripe CLI, z instrukcją instalacji na Windows), proforma PDF, e-maile, faktury przez adapter, go-live guard. ⏸ Poproś o testowy zakup kartą 4242 4242 4242 4242.
4. **Konta i obsługa posprzedażowa.** Logowanie, rejestracja, reset, konto klienta, odstąpienie od umowy, formularz hurtowy, strony informacyjne, szkielety dokumentów prawnych.
5. **Panel admina.** Wszystko z sekcji 10 i skrypt `make-admin`.
6. **Języki, SEO, dostępność, wydajność.** Komplet tłumaczeń, hreflang, JSON-LD, sitemap, testy axe, optymalizacja do celów z sekcji 14.
7. **Testy i dokumentacja.** Testy Playwright: zakup konsumenta w Polsce, zakup firmy z UE z odwrotnym obciążeniem, zakup na Ukrainę (eksport 0%), blokada kraju spoza listy, przelew z proformą, odstąpienie od umowy, zmiana statusu w panelu z e-mailem. Dokumenty po polsku: `README.md` (uruchomienie, zmienne, Supabase, Stripe, Resend, Fakturownia, wdrożenie na Vercel z domeną, webhook produkcyjny), `docs/admin.md` (obsługa panelu krok po kroku), `docs/go-live.md` (checklista startu), `docs/TODO-wlasciciel.md`. ⏸ Zapytaj o zgodę na utworzenie prywatnego repozytorium GitHub i wdrożenie na Vercel; potem przeprowadź właściciela przez te kroki.

Zacznij od etapu 1. Jeśli coś w tym dokumencie jest sprzeczne albo niejasne w sposób, który blokuje pracę, zapytaj krótko; drobne decyzje podejmuj sam i zapisuj w `docs/decyzje.md`.
