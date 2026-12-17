# Decyzje projektowe

Drobne decyzje podjęte w trakcie budowy (format: data – decyzja – powód).

- 2026-12-06 – **Next.js 16.5 z Cache Components** (`cacheComponents: true`, `partialPrefetching: true`) –
  domyślna konfiguracja nowego projektu Next.js; strony statyczne ładują się natychmiast, dane dynamiczne
  (koszyk, konto) doczytują się osobno.
- 2026-12-06 – **TypeScript 5.x** zamiast 7.0 – taką wersję instaluje oficjalny kreator Next.js;
  TypeScript 7 (nowy kompilator) może nie być jeszcze w pełni obsługiwany przez narzędzia Next.js.
- 2026-12-06 – **Prefiks języka zawsze w adresie** (`/pl/...`, `/en/...`), także dla polskiego.
  Adres `/` przekierowuje na język z ciasteczka (wybór użytkownika) albo z przeglądarki (pierwsza wizyta).
  Ciasteczko języka ważne 1 rok.
- 2026-12-06 – **Nazwy folderów stron po angielsku** (`/shop`, `/cart` …), a publiczne adresy
  zlokalizowane (`/pl/sklep`, `/de/warenkorb`). Ukraińskie adresy w transliteracji łacińskiej
  (`/uk/mahazyn`), żeby linki były czytelne i nie zawierały zakodowanych znaków.
- 2026-12-06 – **Nazwy języków w przełączniku** zawsze w ich własnym języku („Deutsch”, „Українська”).
- 2026-12-06 – **FAQ na stronie głównej** jako natywne `<details>` – działa bez JavaScriptu i jest dostępne z klawiatury.
- 2026-12-06 – **Kolory statusów**: dodano warianty tekstowe spełniające WCAG AA (szczegóły w `docs/design.md`).
- 2026-12-06 – **Strony z kolejnych etapów** (sklep, koszyk, konto, strony informacyjne i prawne) mają tymczasową
  treść „Strona w przygotowaniu” i są wyłączone z indeksowania, żeby linki w menu i stopce nie prowadziły do błędu 404.
- 2026-12-06 – **Sprzedaż także do krajów NATO spoza UE** (decyzja właściciela): Albania, Czarnogóra, Islandia,
  Kanada, Macedonia Północna, Norwegia, Turcja, USA, Wielka Brytania. Domyślna lista krajów wysyłki:
  UE-27 + Ukraina + te kraje (`src/lib/countries.ts`). Wysyłka poza UE jest traktowana jak eksport (VAT 0%),
  tak jak Ukraina, w walucie EUR.
- 2026-12-06 – **Testy bazy bez Dockera**: migracje i zasady dostępu (RLS) są testowane na wbudowanym Postgresie
  (PGlite) z małą imitacją Supabase (`tests/db/supabase-stubs.sql`). Typy TypeScript bazy generuje
  `npm run db:types` z tych samych migracji; po podłączeniu projektu można też użyć `npm run db:types:remote`.
- 2026-12-06 – **Dwa projekty Supabase**: teraz projekt testowy (dane testowe, ceny testowe), a przy starcie
  sklepu osobny projekt produkcyjny. Dzięki temu dane testowe nigdy nie trafią do prawdziwego sklepu.
- 2026-12-06 – **Zamówienia zapisuje tylko serwer** (klucz service role) po pełnej walidacji; klient w przeglądarce
  może tylko czytać swoje zamówienia. Zmiana statusu zawsze przez funkcję `set_order_status`, która zapisuje historię.
- 2026-12-06 – **Strefy wysyłki**: PL, EU1 (kraje bliżej: DE, CZ, SK, LT, LV, EE, AT, HU, DK, NL, BE, LU, SI),
  EU2 (pozostałe kraje UE), UA oraz dodatkowa strefa INT dla krajów NATO spoza UE. Podział EU1/EU2 do weryfikacji
  z cennikiem przewoźnika – można go zmienić w ustawieniach.
- 2026-12-06 – **Najniższa cena z 30 dni (Omnibus)**: liczona z historii cen z 30 dni *przed wprowadzeniem obecnej
  ceny*; obecna (obniżona) cena nie jest brana pod uwagę. Historia zapisuje się automatycznie przy każdej zmianie ceny.
- 2026-12-06 – **Ceny przed podaniem adresu**: konsument widzi cenę brutto z polskim VAT 23% (sprzedaż z Polski,
  OSS wyłączony); dokładny VAT liczy się w zamówieniu po podaniu kraju i typu klienta.
- 2026-12-06 – **Stawki VAT krajów UE** pobrane z serwisu Komisji Europejskiej „Your Europe – VAT rates”
  (strona sprawdzona przez KE 13.07.2026): m.in. Estonia 24%, Finlandia 25,5%, Rumunia 21%, Słowacja 23%.
  Oznaczone w ustawieniach jako „do weryfikacji z księgową”.
- 2026-12-06 – **Szacowana data wysyłki na karcie produktu** jest liczona w przeglądarce (strona produktu jest
  statyczna i szybka); data zapisywana w zamówieniu jest liczona na serwerze w chwili składania zamówienia.
- 2026-12-06 – **Adres produktu w innym języku**: jeśli ktoś wejdzie na adres produktu z innego języka
  (np. polski adres w wersji niemieckiej), strona przekierowuje na właściwy adres.
- 2026-12-06 – **Cena przy większej ilości nigdy nie jest wyższa**: przy danej ilości obowiązuje najniższa cena
  spośród progów, które ta ilość osiąga (chroni przed pomyłką przy ustawianiu progów lub promocji).
- 2026-12-06 – **Uprawnienia do tabel nadawane jawnie** (`supabase/migrations/20261206130000_grants.sql`):
  nowe projekty Supabase nie dają już domyślnie dostępu do nowych tabel. Każda nowa tabela musi zostać
  dopisana do uprawnień w migracji.
- 2026-12-06 – **E-maile przy płatności Stripe**: klient dostaje potwierdzenie dopiero po opłaceniu (żeby porzucona
  płatność nie wyglądała na przyjęte zamówienie). Przy przelewie e-mail z proformą wychodzi od razu po złożeniu zamówienia.
- 2026-12-06 – **Panel i e-maile administratora tylko po polsku** (osobny słownik `messages/admin/pl.json`).
- 2026-12-06 – **Strona potwierdzenia zamówienia** otwiera się pod adresem z losowym identyfikatorem zamówienia
  (nie do odgadnięcia); pokazuje numer, kwotę i dane do przelewu, bez pełnych danych osobowych.
- 2026-12-06 – **Firmy z UE z ważnym numerem VAT**: dostawa towarów to WDT ze stawką 0% (adnotacja „reverse charge”),
  sprzedaż na Ukrainę i do krajów NATO spoza UE to eksport 0% – do potwierdzenia z księgową.
- 2026-12-06 – **VIES**: numer sprawdzany na żywo w formularzu i ponownie na serwerze przy składaniu zamówienia.
  Gdy VIES nie działa, zamówienie przyjmujemy z VAT i z flagą do ręcznej weryfikacji.
- 2026-12-06 – **Płatności Stripe**: jedna pozycja na produkt (kwoty brutto z VAT), dostawa jako osobna pozycja;
  suma zawsze sprawdzana z sumą zamówienia. Stripe nie ma języka ukraińskiego – dla `uk` strona płatności dobiera język automatycznie.
- 2026-12-06 – **Stan magazynu** zmniejsza się dopiero po opłaceniu zamówienia (raz na zamówienie).
- 2026-12-06 – **Proforma PDF** z fontem IBM Plex Sans (polskie i ukraińskie znaki); pliki fontów są w repozytorium
  (`src/lib/pdf/fonts`, licencja OFL). Pakiet `@ibm/plex-sans` został odinstalowany, bo przy instalacji wysyła telemetrię do IBM.
- 2026-12-06 – **Blokada startu** działa tylko na produkcji (Vercel production lub `SHOP_ENV=production`); lokalnie i
  na środowisku testowym zamówienia są możliwe.
- 2026-12-06 – **Konta**: logowanie hasłem albo linkiem e-mail; formularze nigdy nie zdradzają, czy dany e-mail ma konto.
  Po potwierdzeniu e-maila zamówienia złożone wcześniej jako gość (ten sam adres) są automatycznie przypisywane do konta.
- 2026-12-06 – **Koszyk na koncie**: po zalogowaniu koszyk z przeglądarki łączy się z koszykiem z konta (dla każdego
  produktu bierzemy większą ilość – nic się nie dubluje).
- 2026-12-06 – **Usunięcie konta (RODO)**: usuwamy konto, profil, adresy i koszyk; zamówienia zostają (z e-mailem i adresami),
  bo wymagają tego przepisy podatkowe – w zamówieniach nie ma już powiązania z kontem.
- 2026-12-06 – **Limity prób** (logowanie, rejestracja, reset hasła, formularz hurtowy, odstąpienie) zapisywane w bazie,
  z adresem IP w postaci skrótu (nie przechowujemy adresów IP). Turnstile włącza się automatycznie po podaniu kluczy.
- 2026-12-06 – **Odstąpienie od umowy**: numer zamówienia + e-mail, wybór produktów i ilości, osobny krok
  „Potwierdzam odstąpienie od umowy”, zapis z dokładnym czasem. Można odstąpić od części produktów; formularz pilnuje,
  żeby nie odstąpić dwa razy od tej samej ilości. Dostępny także dla firm (przedsiębiorcy na prawach konsumenta).
- 2026-12-06 – **Dokumenty prawne** jako pliki Markdown w `content/legal/{język}/` – prawnik lub właściciel może je
  edytować bez programisty. Generator szkieletów nie nadpisuje istniejących plików.
- 2026-12-06 – **Nagłówki bezpieczeństwa**: CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy.
  CSP dopuszcza skrypty inline (wymagane przez Next.js przy stronach statycznych).
- 2026-12-06 – **Panel administratora po polsku** pod adresem `/pl/admin` (osobny układ bez nagłówka sklepu).
  Osoby bez uprawnień widzą zwykłą stronę „nie znaleziono” – panel nie zdradza, że istnieje.
- 2026-12-06 – **Zdjęcia i dokumenty produktów** są wysyłane z przeglądarki prosto do Supabase Storage (uprawnienia admina),
  bo Vercel ogranicza rozmiar żądań do ok. 4,5 MB.
- 2026-12-06 – **Ceny w panelu**: zapis nie zmienia historii cen, jeśli cena się nie zmieniła (ważne dla „najniższej ceny z 30 dni”).
- 2026-12-06 – **Zamówienie u dostawcy (CSV/PDF)** po angielsku – dostawca jest za granicą. CSV z separatorem „;” i BOM (otwiera się poprawnie w Excelu).
- 2026-12-06 – **Specyfikacja produktu**: nazwy parametrów po polsku i angielsku (inne języki opcjonalne – w razie braku
  pokazywana jest wersja angielska), wartość wspólna dla wszystkich języków.
- 2026-12-06 – **hreflang generowany per strona** (wyłączone automatyczne linki next-intl), bo produkty mają inne adresy
  w każdym języku. `x-default` wskazuje wersję polską. Produkt bez tłumaczenia w danym języku nie ma linku w tym języku.
- 2026-12-06 – **robots.txt**: poza sklepem produkcyjnym (`VERCEL_ENV`/`SHOP_ENV` = production) blokuje całą stronę,
  żeby wersje testowe nie trafiły do Google. W produkcji blokuje panel, konto, koszyk, zamówienie i `/api/`.
- 2026-12-06 – **Dane strukturalne (JSON-LD)**: cena w ofercie to cena brutto dla konsumenta (polski VAT) w walucie
  języka strony (PLN dla polskiego, EUR dla pozostałych); dostępność `InStock` / `PreOrder` / `OutOfStock`.
- 2026-12-06 – **Czcionki**: wstępnie pobierane są tylko potrzebne od razu (nagłówki z polskimi znakami, tekst podstawowy);
  cyrylica i czcionka techniczna doładowują się na żądanie. Poprawia czas wyświetlenia strony na telefonie.
- 2026-12-06 – **Pomiar Lighthouse** lokalnie z realnym spowolnieniem sieci (tryb devtools): strona główna 95,
  karta produktu 91–92; dostępność, dobre praktyki i SEO 100. Tryb symulowany na localhost zaniża wynik
  (wszystkie pliki docierają przed pierwszym malowaniem), dlatego ostateczny pomiar – po wdrożeniu.
- 2026-12-06 – **Testy end-to-end** działają na testowym Supabase i w trybie testowym Stripe; płatność potwierdza podpisane
  zdarzenie webhooka (bez wpisywania karty). Tryb testowy (`E2E_TEST_MODE`) zapisuje e-maile lokalnie i akceptuje numery
  VAT „E2E…” bez VIES – jest wyłączony w sklepie produkcyjnym niezależnie od ustawień.
- 2026-12-07 – **Przełącznik sprzedaży** `settings.sales_enabled` (domyślnie wyłączony): bez sprzedaży „Zapytaj o ofertę”
  prowadzi do formularza hurtowego z produktem i ilością, koszyk w nagłówku jest ukryty, zamówienie zablokowane (także na
  serwerze). Włączenie = jedna zmiana w panelu. W produkcji dodatkowo obowiązuje lista warunków startu.
- 2026-12-07 – **Hosting przenośny**: `output: "standalone"`, region `fra1` w `vercel.json`, brak usług Vercel KV/Blob/Edge Config/Analytics;
  `npm run start:standalone` uruchamia sklep na dowolnym serwerze Node.js. Plan Hobby do czasu włączenia sprzedaży.
- 2026-12-07 – **Termin realizacji** domyślnie 7–14 dni (decyzja właściciela); zmiana w panelu: Ustawienia → Termin realizacji.
- 2026-12-12 – **Termin realizacji** domyślnie 7–21 dni (decyzja właściciela, zastępuje 7–14); zmiana w panelu: Ustawienia → Termin realizacji. Wysyłka do wszystkich krajów NATO potwierdzona.
- 2026-12-12 – **E-maile firmowe**: kontakt@tmfiber.pl – publiczny e-mail kontaktowy (*Ustawienia → Dane firmy → E-mail kontaktowy*);
  reklamacje@tmfiber.pl – nowe pole *E-mail do reklamacji*, pokazywane na stronie „Reklamacje i zwroty” (puste = e-mail kontaktowy).
- 2026-12-12 – **Ceny ukryte** (decyzja właściciela): nowy przełącznik `settings.prices_visible` (domyślnie wyłączony) w panelu
  *Ustawienia → Ceny na stronie*. Wyłączony: lista produktów, karta produktu i dane dla Google (JSON-LD) nie zawierają cen,
  klient widzi „Cena na zapytanie”, znika sortowanie po cenie i przełącznik netto/brutto. Ceny w bazie zostają bez zmian.
  Gdy sprzedaż jest włączona, ceny są zawsze widoczne (nie da się sprzedawać bez ceny).
- 2026-12-07 – **Cennik szpul** (brutto, PLN): 10 km 1620 zł, 15 km 2200 zł, 30 km 4600 zł (od właściciela); pozostałe
  długości liniowo: 5 km 1040 zł (krok 10→15 km), 20 km 3000 zł, 25 km 3800 zł, 35 km 5400 zł, 40 km 6200 zł, 50 km 7800 zł
  (krok 15→30 km = 160 zł na 5 km). Ceny w EUR z kursu 4,26 zł/€, pełne euro. Bez rabatów ilościowych (wszystkie produkty).
  Skrypt: `scripts/catalog-update.mjs` (można go uruchomić ponownie, także na bazie produkcyjnej).
- 2026-12-07 – **Zaokrąglenie VAT**: ceny są zapisywane netto, a VAT liczony od ceny netto jednej sztuki. Dla 3000 zł i 65 zł
  brutto nie istnieje cena netto, która daje dokładnie tę kwotę, więc sklep pokazuje 2999,99 zł i 64,99 zł (wybrana kwota
  nie wyższa niż podana). Alternatywa do decyzji z księgową: ceny brutto dla konsumentów („VAT od brutto”).
- 2026-12-07 – **Spool Case by TMFiber** (SKU `CASE-3D`, akcesorium, przedsprzedaż): jedno ogłoszenie dla obudów wszystkich
  wielkości, kolor i długość szpuli klient podaje w zapytaniu o ofertę.
- 2026-12-07 – **Katalog z PDF** („Fiber Optic Spool SPECS.pdf”, FO-SPEC-2025-028): wszystkie 15 długości szpul (1–90 km) z parametrami,
  masą, wymiarami i zdjęciami; moduły sky i ground z parametrami i zdjęciami. Treści w `scripts/catalog-data.mjs`, wgrywanie
  `scripts/catalog-update.mjs` (można uruchomić ponownie, także na bazie produkcyjnej). Pomijamy z PDF: usługi OEM/ODM, system
  podwodny i nawijarkę (to nie produkty sklepu) oraz model producenta (FO-0.25-x).
- 2026-12-07 – **Pochodzenie** (potwierdzone przez właściciela): szpule i moduły „Złożone w Polsce” (Assembled in Poland),
  obudowy Spool Case „Made in Poland”. Kraju pochodzenia podzespołów nie podajemy.
- 2026-12-07 – **Sekcja „Dla firm”** na stronie głównej nie wspomina już o rabatach ilościowych (na razie ich nie ma).
- 2026-12-07 – **Nazwa marki: TMFiber** (wcześniej „TMfiber”). Zmienione w kodzie, tekstach, dokumentach i danych firmy w bazie (migracja `20261207110000_brand_tmfiber.sql`). Bez zmian: oryginalna specyfikacja `PROMPT_SKLEP.md` i adresy/identyfikatory pisane małymi literami (np. `spool-case-tmfiber`).
- 2026-12-07 – **Logo TMFiber** (z `TMFiber_LOGO.jpg` właściciela): nagłówek – wersja bez podpisu „Precision Fiber Solutions” (w małym rozmiarze nieczytelny), stopka, e-maile, obrazek do udostępniania i proforma – pełne logo; ikona strony – dron z symbolem nieskończoności. Tło logo usunięte (przezroczysty PNG w `public/brand/`), na proformie logo na ciemnym tle.

## E-maile logowania (12.12.2026)
- Nadawca e-maili Supabase Auth: `TMFiber <no-reply@tmfiber.pl>` przez SMTP Resend (ten sam dostawca co e-maile zamówień).
- Szablony Auth w `supabase/templates/` (ciemny motyw jak strona, baner z logo, świecącym światłowodem i Spool Case, pasek atutów 1–90 km / 7–21 dni / UE·UA·NATO; pl, uk, reszta en), język z `user_metadata.locale` zapisanego przy rejestracji.
  Temat dwujęzyczny (pl/en), bo Supabase ma jeden temat na szablon.
- E-maile sklepu (zamówienia, powiadomienia, admin) w tym samym ciemnym stylu: baner `public/email/banner.jpg` w nagłówku,
  kolory graphite/bone/sand, suma zamówienia wyróżniona kolorem sand.

## Panel admina – klienci, administratorzy, statystyki (12.12.2026)
- **Lista klientów** łączy konta, zamówienia bez konta i zapytania hurtowe po adresie e-mail (bez nowej tabeli – liczone
  na bieżąco z istniejących danych). „Wydali” = opłacone zamówienia brutto minus zwroty, osobno PLN i EUR.
- **Nadawanie admina** tylko na serwerze (Server Action + klucz serwisowy po sprawdzeniu roli). Zakazane: zmiana własnej roli,
  odebranie roli ostatniemu administratorowi (dodatkowo blokada w bazie – wyzwalacz `profiles_keep_one_admin`), nadanie roli
  kontu bez potwierdzonego e-maila. Każda zmiana w `audit_log` (`admin_granted` / `admin_revoked`, kto i komu).
- **Statystyki strony – własne, bez cookies** zamiast płatnych narzędzi (Plausible zostaje opcjonalnie). Tabela
  `analytics_events`, zapis tylko przez serwer (`/api/t`); identyfikator odwiedzającego = skrót (IP, przeglądarka, dzień, sekret
  serwera), zmienia się codziennie, IP nie jest zapisywane. Pomijane: boty, strony panelu, przeglądarki z Do Not Track / GPC.
  Przechowywanie 13 miesięcy. Wykresy bez dodatkowych bibliotek (SVG), kolory sprawdzone pod kątem daltonizmu.
- Eksport CSV (średnik, UTF-8 z BOM – otwiera się w Excelu); komórki zaczynające się od `=`, `+`, `-`, `@` są poprzedzane
  apostrofem, żeby arkusz nie wykonał danych wpisanych przez klientów.
- 2026-12-12 – **Nowe elementy strony** (wątek „Dodać nowe funkcje do strony”):
  - Sekcja „Dlaczego TMFiber” (strona główna i „O nas”) – akcent na polskość: złożone w Polsce, polska firma i umowa,
    polska faktura, „sprawdzony i certyfikowany” (bez nazw certyfikatów, dopóki nie zostaną podane), jasne zasady.
  - Strona „Dobór szpuli” (`/pl/dobor-szpuli`): tabela wszystkich szpul (długość, masa, wymiary, dostępność) i pole
    „planowana odległość” → najkrótsza szpula nie krótsza niż podana odległość. Bez doliczania zapasu i bez twierdzeń
    o zgodności modułów z długimi szpulami – zasięg modułów odsyła do ich specyfikacji.
  - Karta katalogowa PDF generowana automatycznie z danych produktu (`/api/datasheet/<język>/<SKU>`), tylko gdy właściciel
    nie wgrał własnej. Te PDF-y mogą być indeksowane przez Google (wyjątek w robots.txt).
  - Formularz kontaktowy na stronie Kontakt – wiadomości trafiają do listy „Zapytania” w panelu z notatką
    „Formularz kontaktowy” (bez zmian w bazie). Przyciski WhatsApp/Telegram – numery w Ustawieniach → Dane firmy.
  - Kliknięcia w PDF, WhatsApp, Telegram i wysłanie formularza są liczone w statystykach (etykiety `datasheet`, `whatsapp`,
    `telegram`, `contact_form`).
  - Google Search Console / Bing: znacznik weryfikacyjny z `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION`
    (alternatywnie weryfikacja rekordem TXT w DNS w OVH).
- 2026-12-12 – **Strona główna według scenariusza „Jedna nić. Zero szumu.”** (scenariusz właściciela, wątek „Przebudować stronę
  główną według scenariusza”):
  - Dziewięć scen sterowanych przewijaniem (szum → punkt → nagłówek pisany nicią → wnętrze włókna → „Spróbuj zakłócić” →
    szpula → 20 km na mapie → „Wybierz zasięg” (`/#zasieg`) → parametry → „Połączono”). Kod: `src/components/thread/`.
  - Technika: własny lekki silnik przewijania + Canvas 2D i SVG, bez Three.js, GSAP i Lenis. Powody: brak modelu CAD szpuli,
    szybkie ładowanie, działa na telefonach, nie przejmuje przewijania. Przycisk „Obróć w 3D” pominięty (brak modelu 3D).
  - Obraz z drona w scenie 3 rysowany w przeglądarce (las o świcie), bo nie ma nagrania. Bez dźwięku.
  - Kolory i czcionka nagłówków (Inter Tight) według scenariusza – tylko na stronie głównej; nagłówek i stopka są tu ciemniejsze.
  - Teksty neutralne płciowo: „20 km za nami. Sygnał ani razu nie spadł.” zamiast „Właśnie przewinąłeś…”.
  - Liczby wyłącznie z karty katalogowej / katalogu: powłoka 250 µm, płaszcz 125 µm (norma G.657), rdzeń „ok. 9 µm” (typowo
    dla tego typu włókna – do potwierdzenia), włos „ok. 70 µm”, opóźnienie ok. 5 µs/km (tylko światłowód), naciąg 60 N,
    temperatura −40…+85 °C, tłumienie typowo 0,185 dB/km. Kafelek „Rozwijanie w locie” zastąpiony „Tłumieniem”, dopóki nie
    ma danych z testów.
  - Karty w „Wybierz zasięg” grupują szpule według rozmiaru obudowy (najwyżej 4 karty). Przy wyłączonej sprzedaży przycisk
    „Zapytaj o szpulę X km” prowadzi do formularza hurtowego z wybraną szpulą.
  - Przy powtórnej wizycie intro z szumem jest pomijane; przy ustawieniu „ogranicz ruch” każda scena to jeden nieruchomy kadr.
  - Sekcje „Dlaczego TMFiber” i FAQ zniknęły ze strony głównej (są na stronach „O nas” i „FAQ”).
- **13.12.2026 – kolory całej strony jak na stronie głównej.**
  - Tło całej strony, nagłówka i stopki: `#07080A` (jak strona główna), karty `#0F1216`, linie `#252B32`.
  - Tekst chłodniejszy (`#E9ECEF`, pomocniczy `#9AA1A9`) zamiast ciepłego beżu.
  - Oliwkowe akcenty zastąpione niebieskim kolorem światła („signal”), złoty akcent jak w logo został.
  - E-maile i dokumenty PDF zostają jasne (bez zmian).
- **13.12.2026 – poradniki (SEO) i tytuł strony pod frazy „światłowód do drona / FPV”.**
  - Nowa sekcja „Poradniki” (`/pl/poradniki`, w innych językach np. `/en/guides`, `/de/ratgeber`): 6 artykułów w 10 językach,
    pliki Markdown w `content/guides/{język}/{klucz}.md` (instrukcja w `docs/poradniki.md`). Link w stopce.
  - Tematy pod wyszukiwane frazy: światłowód do drona, dron FPV na światłowodzie, jak dobrać długość światłowodu,
    światłowód czy radio, szpula 10/20/30 km, parametry G.657A2.
  - W artykułach wyłącznie dane z karty katalogowej i strony (G.657A2, 0,25 mm, FC/FC, 60 N, −40…+85 °C, 0,185 dB/km,
    moduły sky/ground, zestawy 25/30/35 km). Brak wymyślonych wyników testów, certyfikatów i mas – masy są w „Doborze szpuli”.
    Zapas 20 % w przykładzie jest wyraźnie opisany jako liczba przykładowa, nie zalecenie.
  - Dane strukturalne: Article + BreadcrumbList; hreflang łączy tłumaczenia tego samego artykułu; artykuły są w mapie strony.
  - Tytuł i opis strony w Google (Metadata) zawierają teraz frazę „Światłowód do drona FPV” we wszystkich językach.
- 2026-12-12 – **Produkty w panelu: ceny dla krajów, szybka zmiana stanu** (wątek „Dodać zarządzanie produktami w panelu”):
  - Cena podstawowa („Wszystkie kraje”) w PLN i EUR, jak dotąd. Dodatkowo opcjonalna cena dla wybranego kraju dostawy
    (`product_prices.country`). Jeśli produkt ma cenę dla kraju, w koszyku i zamówieniu z dostawą do tego kraju
    obowiązuje wyłącznie ona (wszystkie progi ilościowe tego kraju), w przeciwnym razie cena podstawowa.
  - Waluta nadal wynika z kraju (Polska – PLN, reszta – EUR), więc cena kraju jest zawsze w tej walucie. Nowe waluty
    (np. USD, UAH) wymagałyby zmian w Stripe, fakturach i stawkach wysyłki – na razie nie.
  - Strona produktu i listy pokazują cenę podstawową (kraj klienta nie jest jeszcze znany); najniższa cena z 30 dni
    (Omnibus) liczona tylko z ceny podstawowej. Przełącznik „Ceny na stronie” działa bez zmian.
  - Nowy produkt: SKU, typ i nazwa po polsku (adres strony tworzony automatycznie), zapis jako szkic.
  - Lista produktów: stan magazynu i „przedsprzedaż” do zmiany bezpośrednio w tabeli, kolumna „Na stronie” pokazuje,
    co widzi klient (Na stanie / Przedsprzedaż / Chwilowo niedostępny).
  - Ceny sugerowane dla krajów (tylko podpowiedź w panelu, `src/lib/pricing/price-levels.ts`): cena podstawowa ×
    √(poziom cen kraju / poziom cen Polski), w granicach −15% … +30%. Poziomy cen: Eurostat 2024 (część wartości przybliżona;
    UA, US, CA – szacunki). Nic nie zmienia się automatycznie – właściciel sam wpisuje cenę.
  - Kod czyta `product_prices(*)`, więc strona działa także przed wgraniem migracji; zapis cen w panelu wymaga migracji.
- 2026-12-13 – **Ceny tylko dla krajów z white listy** (wątek „Dodać zarządzanie produktami w panelu”):
  - Kraj odwiedzającego z nagłówka Vercel `x-vercel-ip-country` (adres IP). Ceny widać tylko, gdy kraj jest na liście
    „Kraje wysyłki i widocznych cen” (Ustawienia) i przełącznik „Ceny na stronie” jest włączony. Rosja i Białoruś – nigdy.
    Chiny i inne kraje spoza listy – „Zapytaj o ofertę”, dopóki właściciel nie dopisze ich kodu w Ustawieniach.
  - Nieznany kraj na produkcji (brak nagłówka, Tor) – bez cen. Lokalnie i w testach (bez Vercel) – jak dotąd.
  - Ceny nie trafiają do przeglądarki spoza listy: strona główna, sklep, produkt (także dane strukturalne), wycena koszyka
    i składanie zamówienia sprawdzają kraj po stronie serwera. Statyczna wersja strony głównej nie zawiera cen.
  - Ograniczenie: VPN pozwala zmienić widoczny kraj – to zabezpieczenie „rozsądne”, nie absolutne.
- 2026-12-15 – **Google Analytics 4** (wątek „Podpiąć Google Analytics do strony”):
  - Włączane zmienną `NEXT_PUBLIC_GA_MEASUREMENT_ID` (G-…); bez niej nic się nie ładuje i nie ma banera.
  - Skrypt Google ładuje się dopiero po kliknięciu „Akceptuję statystyki” w banerze (bez zgody – zero żądań do Google).
    Oba przyciski wyglądają tak samo (odmowa tak łatwa jak zgoda, wytyczne UODO/EROD). Decyzja w `localStorage`
    (`cookie-consent:v1`), zmiana w stopce „Ustawienia cookies”; wycofanie zgody usuwa cookies `_ga*`.
  - Wyłączone sygnały Google i personalizacja reklam. Tylko sklep, nie panel admina. Zdarzenia sklepu (`track()`, np.
    `add_to_cart`, `rfq_submit`) trafiają też do GA, gdy jest zgoda. Statystyki bez cookies w panelu admina działają dalej.

## Ceny zakupu, marże, dane firmy (16.12.2026)
- Ceny zakupu w osobnej tabeli `product_costs` (dostęp tylko dla serwera, bez polityk RLS dla przeglądarki). Repozytorium jest
  publiczne, więc same kwoty od dostawcy nie są w migracjach – wpisuje je plik SQL z plików projektu albo panel.
- Marża = cena sprzedaży netto − (cena zakupu USD × kurs USD/PLN + koszty dodatkowe). Kursy w ustawieniu `exchange_rates`
  (niepubliczne), domyślnie średni kurs NBP z tabeli A. Suwak: od połowy kosztu do 5× kosztu, krok 1 zł.
- Puste pola firmy (NIP) nie są pokazywane w stopce ani na stronie kontaktu (wcześniej „TODO”).
- TMFiber (Sopot) jako importer i podmiot odpowiedzialny w UE (GPSR) – potwierdzone przez właściciela. Producent: do uzupełnienia.
- Z odpowiedzi dostawcy na stronę trafiły tylko: kod HS szpul, warunki przechowywania i protokół OTDR na życzenie.
  Ceny zakupu, MOQ, warunki płatności, gwarancja dostawcy i dane bankowe – nie są publikowane.

## Język chiński (16.12.2026)
- Chiński uproszczony jako 11. język, kod `zh` (adresy `/zh/...`, `html lang="zh"`, Open Graph `zh_CN`, Stripe `zh`).
- Adresy podstron po chińsku = adresy angielskie (`/zh/shop`, `/zh/wholesale`) – ASCII i czytelne dla klientów B2B.
- Treści produktów (nazwy, opisy) nie mają jeszcze wersji chińskiej – strona pokazuje wtedy wersję angielską (`fallbackChain`).
- PDF (karta katalogowa, proforma) i obrazek do udostępniania są dla `zh` po angielsku: dołączona czcionka IBM Plex nie ma
  znaków chińskich (`src/lib/pdf/locale.ts`).
- Baza: migracja `20261216200000_locale_zh.sql` dopuszcza `zh` w zamówieniach, zapytaniach ofertowych i profilach.
- Tłumaczenie interfejsu i poradników wykonane przez AI – warto, by sprawdził je native speaker.

## Statystyki Vercel (17.12.2026)
- Vercel Web Analytics (`@vercel/analytics`) w układzie sklepu – liczy odsłony na wszystkich wersjach językowych,
  bez cookies, więc bez zgody w banerze; Google Analytics dalej działa tylko po zgodzie.
- Skrypt ładowany tylko w buildach na Vercel (`VERCEL=1`); na innych hostach i w testach e2e go nie ma.
- Z adresów usuwane są parametry zapytania poza `utm_*` (np. identyfikatory sesji płatności).
- Zdarzenia własne (dodanie do koszyka, zapytanie o ofertę) w Vercel wymagają planu Pro – pominięte.
  Te kliknięcia zbiera już własny licznik sklepu (panel → Statystyki) i Google Analytics.
- 2026-12-17 – **Przegląd strony oczami chińskiego dostawcy** (decyzja właściciela): Ukraina i Chiny nie są eksponowane.
  Nagłówki, stopka, „O nas”, FAQ, opis strony i poradniki mówią „UE i kraje NATO” z odesłaniem do pełnej listy krajów
  na stronie „Dostawa i płatności” (Ukraina zostaje w strefach wysyłki i na listach krajów w formularzach). Chiny: tylko
  język chiński w przełączniku, bez innych wzmianek (bez WeChat, bez Chin na liście krajów).
- 2026-12-17 – **Pochodzenie**: „Złożone w Polsce” zastąpione przez „Kontrola jakości i wysyłka z Polski” (strona, poradniki,
  opisy i parametry produktów). Spool Case nadal „Made in Poland”.
- 2026-12-17 – Usunięte do czasu potwierdzenia: „ok. 800 000 km światłowodu dostępne” (deklaracja mocy dostawcy),
  „Sprawdzony i certyfikowany” (zamiast tego „Pełne dane techniczne”), wzmianka o deklaracjach CE na stronie „Do pobrania”.
- 2026-12-17 – Średnica włókna: „0,25 mm” bez tolerancji – karta dostawcy podaje ±0,1 mm dla 1–20 km i ±0,01 mm dla
  dłuższych szpul (niespójne). Pytanie do dostawcy w `docs/TODO-wlasciciel.md`.
- 2026-12-17 – Wersja chińska: nazwy, opisy i parametry produktów po chińsku (`zh` w `scripts/catalog-data.mjs`, na produkcji
  plik SQL z plików projektu `dostawca/opisy-produktow-zh-i-pochodzenie.sql`); spokojniejsze sformułowania przy zakłóceniach;
  znak „。” między statusem a terminem dostępności (`Availability.withDetail`).
