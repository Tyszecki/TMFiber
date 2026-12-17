# Do uzupełnienia przez właściciela

Lista danych, których nie wolno wymyślać. Sklep nie przyjmie zamówień w produkcji, dopóki
najważniejsze pozycje nie zostaną uzupełnione (lista warunków pojawi się w panelu admina).

## Marka i firma
- [x] Nazwa marki: TMFiber
- [ ] Domena sklepu – zmienna `NEXT_PUBLIC_SITE_URL`
- [x] Nazwa firmy: TMFiber
- [x] Telefony: +48 691 109 100, +48 514 259 564
- [x] Adres firmy (81-815 Sopot, ul. Józefa Kraszewskiego 32) i e-mail kontaktowy (kontakt@tmfiber.pl) – 16.12.2026
- [ ] NIP i pełna nazwa rejestrowa – na razie celowo nie podajemy (pusty NIP nie jest pokazywany na stronie)
- [ ] Numery kont bankowych do faktur proforma: PLN i EUR (z nazwą banku i SWIFT/BIC) – na razie nie podajemy, sprzedaż wyłączona
- [x] Adres do zwrotów towaru – taki sam jak adres firmy (16.12.2026)
- [x] Importer / podmiot odpowiedzialny w UE: TMFiber, Sopot (potwierdzone 16.12.2026)
- [ ] Dane producenta (fabryka w Chinach) do bloku GPSR: pełna nazwa, adres, kontakt – z licencji firmy od dostawcy

## Produkty
- [ ] Parametry techniczne każdej szpuli (typ włókna, tłumienność, średnica, masa, wymiary, temperatura pracy itd.)
- [ ] Parametry modułów sky i ground
- [ ] Zawartość opakowania każdego produktu
- [ ] Ceny netto w PLN i EUR, progi ilościowe
- [x] Zdjęcia produktów (prawdziwe, potwierdzone 16.12.2026)
- [ ] Karty katalogowe (PDF) i deklaracje zgodności CE
- [ ] Ostrzeżenia bezpieczeństwa dla każdego produktu (GPSR), najlepiej z instrukcji producenta
- [x] Kod celny (HS) szpul: 8544700000 (od dostawcy, 16.12.2026)
- [ ] Tolerancja średnicy włókna od dostawcy (karta podaje ±0,1 mm dla 1–20 km i ±0,01 mm dla dłuższych) – na stronie na razie samo „0,25 mm”
- [ ] Moduł sky ma status „W magazynie” (stan > 0) – jeśli fizycznie go nie ma, ustawić stan 0 w panelu (Produkty)
- [ ] Potwierdzić z dostawcą termin 7–21 dni (czas produkcji, odprawa w Chinach, transport)
- [ ] Umowa z dostawcą na sprzedaż pod marką TMFiber (OEM) i zgoda na użycie jego opisów i zdjęć

> Informacja z etykiety od dostawcy (tylko do wiadomości, **nie** jest przypisana do żadnego produktu):
> szpula 25,8 km, wymiary 147 × 276 mm, masa 2,50 kg. Włókno deklarowane jako G.657.A2 – do potwierdzenia kartą techniczną.

## Wysyłka i sprzedaż
- [ ] Stawki wysyłki dla stref PL, EU1, EU2, UA, INT (progi wagowe) i ewentualny próg darmowej dostawy
- [ ] Sprawdzenie podziału krajów na strefy EU1 i EU2 (propozycja w `docs/decyzje.md`)
- [x] Masa każdego produktu – z karty katalogowej dostawcy (włókno 80 g/km + obudowa), potwierdzone 16.12.2026
- [ ] Przewoźnicy (UE, Ukraina, kraje NATO spoza UE)
- [ ] Stawki wysyłki dla krajów NATO spoza UE (USA, Kanada, Wielka Brytania, Norwegia, Turcja itd.) – osobna strefa
- [ ] Sprawdzenie z doradcą celnym / prawnikiem wymogów eksportowych dla tych krajów (np. USA, Wielka Brytania)
- [ ] Decyzja o rejestracji w OSS (VAT kraju klienta dla konsumentów z UE) – do ustalenia z księgową
- [ ] Próg wartości zamówienia firmowego wymagający oświadczenia o użytkowniku końcowym
- [ ] Próg ilości od nowego klienta wymagający weryfikacji

## Do sprawdzenia z księgową
- [ ] Sposób fakturowania: firmy z UE z ważnym VAT → faktura WDT 0%; Ukraina i kraje NATO spoza UE → faktura eksportowa 0%; konsumenci z UE → polski VAT 23% (OSS wyłączony)
- [ ] Czy rejestrujemy się do OSS (wtedy VAT kraju klienta dla konsumentów z UE)
- [ ] Stawki VAT krajów UE w ustawieniach (źródło: Komisja Europejska, 13.07.2026)
- [ ] Kurs przeliczenia faktur w EUR (ustawiony: NBP) i oznaczenia płatności w Fakturowni

## Konta klientów
- [ ] Supabase → Authentication → URL Configuration: dodać adresy przekierowań (instrukcja w README, sekcja „Logowanie klientów”)

## Dokumenty prawne
- [ ] Regulamin, polityka prywatności, polityka cookies – treść od prawnika. Szkielety z nagłówkami są w `content/legal/{język}/` (10 języków). Po wpisaniu treści zmienić `status: draft` na `status: final` i ustawić numer wersji
- [ ] Zasady reklamacji (strona „Reklamacje i zwroty”) i adres zwrotów (ustawienie `return_address`)
- [ ] Tekst „O nas”

## Konta w usługach (każde zakłada właściciel sam)
- [ ] Supabase (baza danych, region Frankfurt) – etap 2: **projekt testowy** (instrukcja w README, sekcja „Baza danych”)
- [ ] Stripe (płatności) – etap 3: konto testowe, instrukcja w README (sekcja „Płatności”)
- [ ] Stripe: włączenie BLIK i Przelewy24 w panelu (Settings → Payments → Payment methods)
- [ ] Resend (e-maile) i weryfikacja domeny – etap 3
- [ ] Fakturownia (faktury, KSeF) – etap 3
- [ ] Vercel (hosting): na razie darmowy plan Hobby (sprzedaż wyłączona); kroki w README, sekcja „Wdrożenie na Vercel”, lista startowa: `docs/go-live.md`
- [ ] Projekt **produkcyjny** Supabase (osobny od testowego) – przed startem

## Etap 6 – SEO i wydajność
- [ ] Przy wdrożeniu ustawić `NEXT_PUBLIC_SITE_URL` na docelowy adres sklepu (np. `https://tmfiber.pl`) – od tego zależą
      linki w mapie strony, hreflang, dane dla Google i obrazki do udostępniania.
- [ ] Po wdrożeniu: dodać sklep do Google Search Console i zgłosić mapę strony `https://twojadomena/sitemap.xml`.
- [ ] Po wdrożeniu: sprawdzić wynik w https://pagespeed.web.dev/ dla strony głównej i karty produktu (cel ≥ 90 na telefonie).
- [x] Prawdziwe zdjęcia produktów – mają duży wpływ na wygląd w Google i przy udostępnianiu linków.

## Przed włączeniem sprzedaży (przełącznik: panel → Ustawienia → Sprzedaż)
- [ ] Vercel: przejście na plan **Pro** (Hobby jest tylko do użytku niekomercyjnego)
- [ ] Zapytanie do **supportu Vercel** o zgodę na hosting sklepu z tym asortymentem – odpowiedź zachować na piśmie
- [ ] **Pisemna akceptacja Stripe** dla asortymentu (szpule i moduły do bezzałogowców, wysyłka na Ukrainę i do krajów NATO)
- [ ] **Domena u niezależnego rejestratora** (nie przez Vercel), konto rejestratora tylko na właściciela, blokada transferu
- [ ] Cała lista `docs/go-live.md`

## Cennik i katalog (7.12.2026)
- [ ] Ceny w euro – wyliczone z cen złotowych po kursie 4,26 zł/€ i zaokrąglone do pełnych euro (np. 10 km = 309 € netto). Do potwierdzenia lub podania własnych.
- [ ] Ceny szpul wyliczone tą samą zasadą co 5–50 km: 1 km 947 zł, 2 km 970 zł, 3 km 994 zł, 45 km 7000 zł, 60 km 9400 zł, 90 km 14 200 zł brutto. Do potwierdzenia.
- [ ] 20 km pokazuje 2999,99 zł, 90 km 14 199,99 zł, obudowa 64,99 zł – patrz `docs/decyzje.md` (zaokrąglenie VAT); decyzja, czy tak zostaje.
- [ ] Ceny modułów sky i ground oraz zestawów (KIT-25K/30K/35K) – nadal testowe; zestawy nie mają też zdjęć ani parametrów (nie ma ich w PDF).
- [ ] Stany magazynowe – testowe (np. moduł sky „na stanie”).
- [ ] 3 km: w PDF masa „0.45g” – przyjęto 0,45 kg (oczywista pomyłka w PDF). 90 km: w PDF „368x192 mm” – przyjęto wysokość 368 mm, średnica 192 mm; materiał obudowy nie podany.
- [ ] GPSR: producent (nazwa, adres, kontakt) i ostrzeżenia bezpieczeństwa – nadal puste przy wszystkich produktach. Jeśli to Ty składasz produkty w Polsce, możesz figurować jako producent – do potwierdzenia z prawnikiem.
- [ ] Spool Case: materiał wydruku i wymiary dla poszczególnych długości szpul (masa 150 g – ustawiona).
- [ ] Moduły: zawartość opakowania (w PDF brak).

## Panel admina – statystyki (12.12.2026)
- [ ] Zgoda na uruchomienie zmiany w bazie produkcyjnej `20261212180000_admin_analytics.sql` (tabela statystyk + blokada
      usunięcia ostatniego administratora). Bez niej panel działa, tylko zakładka „Statystyki” nie zbiera danych.
- [ ] Prawnik: dopisać do polityki prywatności krótką informację o statystykach bez cookies (co zbieramy: odwiedzone strony,
      kliknięcia, kraj, typ urządzenia, źródło wejścia; bez IP i bez cookies; przechowywanie 13 miesięcy).

## Nowe elementy strony (12.12.2026)
- [ ] Panel → Ustawienia → Dane firmy: wpisać numer WhatsApp i Telegram (+48 514 259 564) – dopiero wtedy pojawią się przyciski.
- [ ] Nazwy certyfikatów (np. CE, badania) – jeśli są, dopisać je w sekcji „Dlaczego TMFiber” i dodać skany do dokumentów.
- [ ] Google Search Console i Bing Webmaster Tools – założyć konto i zweryfikować stronę (rekord TXT w OVH albo kod
      w Vercel: `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`), potem zgłosić `https://www.tmfiber.pl/sitemap.xml`.
- [ ] Zdjęcia zestawów i film z rozwijania szpuli (po sesji u fotografa).
- [ ] Strona „O nas”: krótka historia firmy / kim jesteśmy (2–4 zdania) i zdjęcia zespołu lub warsztatu – dopiszę je w nowym układzie strony.

## Strona główna „Jedna nić” (12.12.2026)
- [ ] Potwierdzić średnicę rdzenia włókna (na stronie „ok. 9 µm”).
- [ ] Wyniki prób, jeśli są: promień gięcia, siła zerwania, prędkość rozwijania w locie – dodam je do sceny „Parametry”.
- [ ] Certyfikaty, logotypy klientów i liczba wysłanych kilometrów („Wysłaliśmy już X km”) – do paska zaufania.
- [ ] Krótkie nagranie z drona (las o świcie, 10–20 s) – zastąpi rysowany obraz w scenie „Spróbuj zakłócić”.
- [ ] Model CAD szpuli (STEP/glTF) – wtedy można dodać obracanie w 3D.

## Google Analytics (15.12.2026)
- [x] Założyć usługę Google Analytics 4 i strumień danych dla `https://www.tmfiber.pl` (instrukcja w opisie PR / w wątku).
      Jeden identyfikator działa na obu domenach (tmfiber.pl i tmfiber.eu).
- [x] Vercel → projekt tm_fiber → Settings → Environment Variables: `NEXT_PUBLIC_GA_MEASUREMENT_ID` = identyfikator
      zaczynający się od `G-` (środowisko Production), potem Redeploy. Bez tej zmiennej GA i baner cookies są wyłączone.
- [ ] GA → Administracja → Ustawienia danych → Przechowywanie danych: wybrać 14 miesięcy (domyślnie 2 miesiące).
- [ ] Prawnik: polityka prywatności – Google Analytics (Google Ireland Ltd.) jako odbiorca danych, podstawa: zgoda,
      możliwy transfer do USA (EU-U.S. Data Privacy Framework). Polityka cookies ma już wpisane cookies `_ga`.

## Statystyki Vercel (17.12.2026)
- [x] Włączone Vercel Web Analytics w projekcie tm_fiber (plan Hobby, bez opłat). Wyniki: Vercel → tm_fiber → Analytics.
- [ ] Prawnik: polityka prywatności – Vercel Web Analytics (Vercel Inc.) jako dostawca statystyk bez cookies
      (odwiedzone strony, kraj, urządzenie, przeglądarka, źródło wejścia; bez cookies, odwiedzający rozpoznawany
      tylko przez skrót ważny jeden dzień), podstawa prawna i ewentualny transfer do USA – do oceny prawnika.

## Ceny i marże (16.12.2026)
- [ ] Uruchomić plik SQL `zmiany-16-12-2026.sql` (pliki projektu → panel-admina/ceny-i-marze) w Supabase → SQL Editor na bazie produkcyjnej.
      Zakłada tabelę cen zakupu, wpisuje dane firmy, adres zwrotów, importera, zmiany w opisach szpul i ceny zakupu od dostawcy.
- [ ] Panel → Ceny i marże: kliknąć „Pobierz aktualne kursy NBP”, potem suwakiem ustawić cenę sprzedaży każdego produktu.
- [ ] Ceny zakupu są tylko dla 10, 20, 25, 30 i 35 km oraz modułów sky/ground. Pozostałe długości (1–5, 15, 40–90 km) i Spool Case – do uzupełnienia.
- [ ] Koszty dodatkowe na sztukę (transport z Chin, cło, opakowanie) – wpisać w polu „Koszty dodatkowe”, żeby marża była prawdziwa.

## Język chiński (16.12.2026)
- [ ] Uruchomić w produkcyjnej bazie migrację `20261216200000_locale_zh.sql` (Supabase → SQL Editor) **przed** wdrożeniem.
- [ ] Sprawdzenie tłumaczenia przez osobę znającą chiński (interfejs, poradniki).
- [ ] Opcjonalnie: chińskie nazwy i opisy produktów (teraz wersja angielska).
