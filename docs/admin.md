# Panel administratora – obsługa krok po kroku

Adres: `https://twojadomena.pl/pl/admin` (lokalnie: http://localhost:3000/pl/admin).
Panel widzą tylko konta z rolą administratora – inni widzą stronę „nie znaleziono”.

## Pierwsze uruchomienie
1. Załóż zwykłe konto w sklepie (**Zaloguj się → Załóż konto**) i potwierdź e-mail.
2. W PowerShellu w folderze sklepu wpisz:
   ```
   npm run make-admin -- twoj@email.pl
   ```
3. Odśwież stronę i wejdź na `/pl/admin`.

## Pulpit
- **Warunki uruchomienia sprzedaży** – lista rzeczy, których brakuje, żeby prawdziwy sklep przyjmował zamówienia.
- Liczniki: nowe opłacone zamówienia, wstrzymane do weryfikacji, nowe zapytania hurtowe, nowe odstąpienia.
- **Do zamówienia u dostawcy** – suma sztuk z opłaconych zamówień, których jeszcze nie zamówiłeś.

## Codzienna obsługa zamówień
1. **Zamówienia** – filtruj po statusie, płatności, produkcie, kwocie, dacie, kraju, typie klienta lub wpisz numer, e-mail,
   firmę, telefon albo NIP. Kliknij nagłówek kolumny, aby posortować. Przycisk **Eksport CSV** pobiera przefiltrowaną listę
   (otwiera się w Excelu).
2. W szczegółach zamówienia:
   - **Zmiana statusu** – wybierz status, opcjonalnie notatkę; zaznaczone „Wyślij e-mail do klienta” wysyła wiadomość w języku klienta.
   - **Przesyłka** – najpierw wpisz przewoźnika, numer i link do śledzenia, potem ustaw status „Wysłane” (e-mail zawiera dane przesyłki).
   - **Przelew** – gdy pieniądze wpłyną na konto, kliknij „Oznacz przelew jako opłacony” (status, stan magazynu, e-maile, faktura dzieją się automatycznie).
   - **Zwrot przez Stripe** – puste pole = zwrot całości; można wpisać część kwoty. Zwrot przelewem robisz w banku i oznaczasz przyciskiem.
   - **Faktura** – jeśli wystawienie w Fakturowni się nie udało, widać błąd i przycisk „Wystaw / ponów fakturę”.
3. **Zamówienia wstrzymane do weryfikacji** (⚑) – sprawdź powody (np. nieważny VAT, adres w obwodzie wymagającym weryfikacji).
   Jeśli wszystko w porządku, ustaw status „Opłacone” – wtedy zostanie wystawiona faktura. Jeśli nie – „Anulowane” i zwrot pieniędzy.

## Zamówienia u dostawcy (raz w tygodniu)
1. **Zamówienia u dostawcy** – zaznacz opłacone zamówienia (domyślnie wszystkie) i kliknij „Utwórz z zaznaczonych”.
2. Pobierz **CSV** lub **PDF** z sumą sztuk per SKU i wyślij dostawcy.
3. Ustaw status partii „zamówione” i użyj „Status wszystkich zamówień klientów” → „Zamówione u producenta” (klienci dostaną e-mail).
4. Kolejne etapy (w transporcie, odprawa celna, gotowe do wysyłki) ustawiasz tak samo, całą partią.

## Produkty
- **Nowy produkt**: SKU (np. `SP-25K`) i typ → otwiera się edycja. Nowy produkt jest „szkicem” – nie widać go w sklepie.
- **Podstawowe dane**: status (aktywny = widoczny), długość, masa (potrzebna do kosztu wysyłki), wymiary, stan magazynu, przedsprzedaż, własny termin.
- **Ceny**: netto w PLN i EUR; próg „od ilości 1” to cena podstawowa, kolejne progi to rabaty ilościowe; „cena przed obniżką” pokazuje przekreśloną cenę i najniższą cenę z 30 dni.
- **Tłumaczenia**: nazwa, adres (slug – małe litery i myślniki), opisy, zawartość opakowania, SEO – dla każdego języka.
- **Specyfikacja i GPSR**: parametry techniczne, producent, podmiot odpowiedzialny w UE, ostrzeżenia bezpieczeństwa.
- **Zdjęcia i dokumenty**: wyślij plik; kolejność zdjęć zmieniasz strzałkami.

## Ceny i marże
- Zakładka **Ceny i marże**: wszystkie produkty na jednej stronie. Dla każdego: cena zakupu od dostawcy (USD za sztukę),
  koszty dodatkowe (zł za sztukę: transport, cło, opakowanie), moja cena netto w zł i **suwak**, który ją podnosi
  lub obniża. Obok widać **marżę na czysto** (cena netto minus koszt) w złotych i w procentach. VAT nie jest wliczany do marży.
- Na górze kursy walut: przycisk „Pobierz aktualne kursy NBP” albo wpisanie ręczne. Koszt w zł = cena USD × kurs USD + koszty dodatkowe.
- „Zapisz” ustawia cenę podstawową (1 szt., wszystkie kraje) w PLN i – jeśli zaznaczone – w EUR przeliczoną kursem
  i zaokrągloną do pełnych euro. Ceny dla poszczególnych krajów i progi ilościowe zostają bez zmian (karta produktu).
- Ceny zakupu widzi tylko serwer panelu – nie trafiają na stronę ani do przeglądarki klienta.

## Zapytania hurtowe i odstąpienia
- **Zapytania hurtowe**: odpowiedz bezpośrednio z panelu (e-mail w szacie sklepu), zmieniaj status.
- **Odstąpienia**: sprawdź pozycje, po otrzymaniu towaru ustaw „towar odebrany”, zrób zwrot pieniędzy w zamówieniu,
  potem „zwrócono pieniądze” (zamówienie dostanie status „Odstąpiono od umowy”).

## Klienci
Jedna lista wszystkich klientów: konta, zamówienia bez konta i osoby, które wysłały zapytanie hurtowe (łączone po e-mailu).
- Szukaj po e-mailu, imieniu, firmie, telefonie lub NIP.
- Filtry: produkt (kupił / pytał w zapytaniu), wydana kwota od–do (PLN lub EUR), rodzaj klienta, typ, kraj, data
  (założenia konta, zamówienia, zapytania lub ostatniej aktywności), tylko administratorzy.
- Sortowanie po kwocie, liczbie zamówień, zapytaniach, dacie. **Eksport CSV** pobiera przefiltrowaną listę.
- Kliknięcie e-maila otwiera kartę klienta: dane, zamówienia, zapytania, kupione produkty i uprawnienia.

## Administratorzy
- Lista obecnych administratorów, nadawanie uprawnień po e-mailu (osoba musi mieć konto z potwierdzonym e-mailem)
  i odbieranie uprawnień. To samo można zrobić na karcie klienta.
- Nie można zmienić własnych uprawnień ani odebrać ich ostatniemu administratorowi.
- Historia: kto komu i kiedy nadał lub odebrał uprawnienia, oraz ostatnie działania w panelu.

## Statystyki
Odwiedzający, odsłony, wyświetlenia produktów, kliknięcia „Zapytaj o ofertę”, wysłane zapytania, ruch dzień po dniu,
najczęściej oglądane produkty i zakładki, co klienci klikają, skąd przychodzą (Google, Facebook, kampanie UTM), kraje,
urządzenia i języki. Okres: 7, 30, 90 lub 365 dni, z porównaniem do poprzedniego okresu.
Statystyki działają bez plików cookie (bez zgody i banera): nie zapisujemy adresów IP; odwiedzający jest liczony
jako unikalny w ramach jednego dnia. Dane starsze niż 13 miesięcy są usuwane automatycznie.

## Ustawienia
Dane firmy, konta bankowe, podmiot odpowiedzialny w UE, adres zwrotów, termin realizacji, kraje wysyłki, strefy i stawki
wysyłki, VAT i OSS, progi weryfikacji, dokumenty prawne i adresy powiadomień. Każda zmiana jest widoczna w sklepie od razu.

Każda czynność w panelu jest zapisywana w dzienniku zdarzeń (kto, co, kiedy).
