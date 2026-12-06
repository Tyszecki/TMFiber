# Sklep – szpule światłowodowe

Sklep internetowy (B2C i B2B) w Next.js. Dokumentacja jest uzupełniana po każdym etapie budowy;
pełna wersja (Supabase, Stripe, Resend, Fakturownia, wdrożenie na Vercel) powstanie w etapie 7.

## Uruchomienie na własnym komputerze

Wymagany Node.js 24 (lub nowszy) – https://nodejs.org

1. Otwórz terminal w folderze `D:\Sklep`.
2. Za pierwszym razem zainstaluj zależności:
   ```
   npm install
   ```
3. Uruchom stronę:
   ```
   npm run dev
   ```
4. Otwórz w przeglądarce: http://localhost:3000
   - przewodnik stylu (kolory, przyciski, karta produktu): http://localhost:3000/pl/styleguide
5. Zatrzymanie: w terminalu `Ctrl + C`.

## Ustawienia (klucze)

Skopiuj plik `.env.example` jako `.env.local` i uzupełnij wartości w edytorze (opis każdej
zmiennej jest w pliku). Plik `.env.local` nigdy nie trafia do repozytorium.

## Baza danych (Supabase)

Na razie podłączamy **projekt testowy**. Osobny projekt produkcyjny założymy przy starcie sklepu.

1. Załóż konto na https://supabase.com (może być logowanie przez GitHub lub e-mail).
2. Kliknij **New project**:
   - Name: `tmfiber-test`
   - Database password: kliknij **Generate a password** i zapisz hasło w menedżerze haseł (będzie potrzebne w kroku 5)
   - Region: **Central EU (Frankfurt)**
   - Plan: Free wystarczy na testy
3. Poczekaj, aż projekt się utworzy (1–2 minuty).
4. W terminalu w folderze `D:Sklep` wpisz:
   ```
   npx supabase login
   ```
   Otworzy się przeglądarka – zatwierdź logowanie.
5. Połącz folder z projektem:
   ```
   npx supabase link
   ```
   Wybierz z listy projekt `tmfiber-test` i wpisz hasło bazy z kroku 2.
6. Skopiuj plik `.env.example` jako `.env.local` i uzupełnij w edytorze trzy wartości
   (Supabase → Project Settings → API Keys / Data API):
   - `NEXT_PUBLIC_SUPABASE_URL` – adres projektu (https://….supabase.co)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` – klucz publiczny (publishable / anon)
   - `SUPABASE_SERVICE_ROLE_KEY` – klucz tajny (secret / service_role) – **nikomu go nie pokazuj**
7. Napisz w czacie „gotowe”. Wgranie struktury bazy i danych testowych wykonam po Twoim potwierdzeniu:
   ```
   npx supabase db push --include-seed            # tabele, zabezpieczenia, produkty (szkice)
   npx supabase db query --remote -f supabase/seed.dev.sql   # TYLKO projekt testowy: ceny i stawki testowe
   ```

Pliki bazy:
- `supabase/migrations/` – struktura bazy (jedyny sposób zmian w bazie)
- `supabase/seed.sql` – 14 produktów jako szkice, nazwy w 10 językach (generowane: `npm run db:seed:generate`)
- `supabase/seed.dev.sql` – **tylko do testów**: ceny, wagi, stany i stawki wysyłki testowe

## Logowanie klientów (Supabase Auth)

1. Supabase → **Authentication → URL Configuration**:
   - **Site URL**: adres sklepu (lokalnie `http://localhost:3000`, na produkcji `https://twojadomena.pl`)
   - **Redirect URLs**: dodaj `http://localhost:3000/**` oraz (na produkcji) `https://twojadomena.pl/**`
   Bez tego linki z e-maili (potwierdzenie konta, logowanie linkiem, reset hasła) nie zadziałają.
2. Wbudowana poczta Supabase wysyła e-maile tylko do członków zespołu projektu i ma niski limit – do testów wystarczy,
   na produkcję ustaw własny serwer SMTP przez Resend (sekcja „E-maile”).
3. Pierwszy administrator: załóż konto w sklepie, potwierdź e-mail, potem `npm run make-admin -- email@domena`.
   Panel: `/pl/admin`. Obsługa panelu krok po kroku: `docs/admin.md`.

## Płatności (Stripe) – tryb testowy

1. Załóż konto na https://dashboard.stripe.com/register. Nowe konto działa w **trybie testowym** – żadne pieniądze nie są pobierane.
2. Zainstaluj Stripe CLI: w PowerShellu wpisz
   ```
   winget install Stripe.StripeCli
   ```
   Zamknij i otwórz PowerShell ponownie.
3. Logowanie CLI nie jest wymagane – CLI może działać na samym kluczu tajnym (krok 5).
4. Klucz tajny: w panelu Stripe kliknij **Developers** (lewy dolny róg) → **API keys** → przy **Secret key** kliknij **Reveal test key** i skopiuj (zaczyna się od `sk_test_`). Wklej go w `.env.local` po `STRIPE_SECRET_KEY=`.
   Klucz publiczny (`pk_test_…`) wpisz po `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=` (na razie nieużywany, przyda się później).
5. Webhook lokalnie – w osobnym oknie PowerShell (musi być otwarte podczas testów):
   ```
   stripe listen --api-key TWÓJ_KLUCZ_sk_test --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,charge.refunded --forward-to localhost:3000/api/stripe/webhook
   ```
   Sekret `whsec_…` (stały dla danego klucza; wypisuje go też `stripe listen --api-key … --print-secret`) wpisz w `.env.local` po `STRIPE_WEBHOOK_SECRET=` i uruchom ponownie `npm run dev`.
6. BLIK i Przelewy24: w panelu Stripe **Settings → Payments → Payment methods** włącz BLIK i Przelewy24 (działają tylko dla płatności w PLN; Przelewy24 także w EUR).
7. Testowa karta: `4242 4242 4242 4242`, dowolna przyszła data, dowolny CVC.

Produkcja: w panelu Stripe **Developers → Webhooks → Add endpoint** z adresem `https://TWOJA-DOMENA/api/stripe/webhook` i zdarzeniami:
`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`,
`checkout.session.expired`, `charge.refunded`. Sekret tego endpointu wpisz w zmiennych środowiskowych Vercel.

## E-maile (Resend)

Bez klucza `RESEND_API_KEY` sklep działa, a e-maile nie są wysyłane (w konsoli widać tylko tytuł).
Podgląd wszystkich e-maili w 10 językach (tryb deweloperski): http://localhost:3000/api/dev/emails

1. Konto: https://resend.com → **API Keys** → **Create API key** → wpisz w `.env.local` jako `RESEND_API_KEY`.
2. Bez zweryfikowanej domeny Resend wysyła tylko z `onboarding@resend.dev` i tylko na adres właściciela konta Resend.
3. Domena sklepu: **Domains → Add domain**, dodaj rekordy DNS u rejestratora domeny, potem ustaw `EMAIL_FROM`,
   np. `TMFiber <zamowienia@twojadomena.pl>`.
4. E-maile logowania z Supabase z domeny sklepu: Supabase → **Authentication → Emails → SMTP Settings**:
   host `smtp.resend.com`, port `465`, użytkownik `resend`, hasło = klucz API Resend, nadawca z Twojej domeny.

## Faktury (Fakturownia)

Domyślnie wyłączone (`INVOICING_ENABLED=false`). Po włączeniu sklep po opłaceniu zamówienia tworzy fakturę w Fakturowni
(wysyłkę do KSeF wykonuje Fakturownia – tryb automatycznej wysyłki ustawia się w jej panelu).
1. `FAKTUROWNIA_DOMAIN` – nazwa konta, np. `mojafirma` dla `mojafirma.fakturownia.pl`.
2. `FAKTUROWNIA_API_TOKEN` – Ustawienia → Ustawienia konta → Integracja → Kod autoryzacyjny API.
3. Sposób wystawiania faktur (WDT dla firm z UE, eksport, OSS) jest opisany w `src/lib/invoices/fakturownia.ts` –
   **do sprawdzenia z księgową przed startem**.

## Testy automatyczne (end-to-end)

`npm run test:e2e` buduje sklep, uruchamia go na porcie 3200 w **trybie testowym** i przechodzi w przeglądarce:
zakup konsumenta w Polsce, zakup firmy z UE (odwrotne obciążenie), wysyłkę na Ukrainę (eksport 0%), blokadę krajów
spoza listy, przelew z proformą, odstąpienie od umowy, zmianę statusu w panelu z e-mailem oraz testy dostępności (axe).

- Testy działają na **testowym** projekcie Supabase i w trybie testowym Stripe (klucze z `.env.local`).
  Płatność jest potwierdzana podpisanym zdarzeniem webhooka – nie wpisuje się danych karty.
- Tryb testowy (`E2E_TEST_MODE=1`) działa tylko poza sklepem produkcyjnym: e-maile trafiają do folderu `.e2e/outbox`
  zamiast do klientów, a numery VAT zaczynające się od `E2E` są uznawane za ważne bez pytania VIES.
- Testy po sobie sprzątają: usuwają swoje zamówienia (adresy `e2e+…@example.com`) i konto admina, przywracają stan magazynu.
- Jednorazowo trzeba pobrać przeglądarkę testową: `npx playwright install chromium`.

## Sprzedaż wyłączona / włączona

Na start sklep działa **bez sprzedaży online**: zamiast „Dodaj do koszyka” i „Kup teraz” klienci widzą „Zapytaj o ofertę”
(formularz hurtowy z wybranym produktem i ilością), koszyk jest ukryty, a strona zamówienia pokazuje
„Sklep wkrótce przyjmie zamówienia”. Klucze Stripe nie są wtedy potrzebne.
Sprzedaż włącza się w panelu: *Ustawienia → Sprzedaż → „Sprzedaż włączona”* (bez zmian w kodzie). W sklepie produkcyjnym
zamówienia ruszą dopiero, gdy pulpit nie pokazuje brakujących warunków startu (`docs/go-live.md`).

## Wdrożenie na Vercel (produkcja)

Kod jest przenośny: zwykłe trasy Node.js, `output: "standalone"`, bez usług specyficznych dla Vercel (KV, Blob, Edge Config,
Analytics), adres strony z `NEXT_PUBLIC_SITE_URL`. Region funkcji: Frankfurt (`vercel.json`). Na innym serwerze z Node.js:
`npm run build`, potem `npm run start:standalone` (port z `PORT`, domyślnie 3000).
Plan: na razie **Hobby** (darmowy, bez sprzedaży); przed włączeniem sprzedaży – **Pro** (patrz `docs/go-live.md`).
Wdrożenie dopiero po akceptacji wyglądu i zgodzie właściciela.

> Przed wdrożeniem przejdź listę `docs/go-live.md`. Sklep sam blokuje zamówienia, dopóki warunki startu nie są spełnione.

1. **Repozytorium**: prywatne repozytorium na GitHubie z kodem sklepu (plik `.env.local` nigdy tam nie trafia).
2. **Supabase – osobny projekt produkcyjny** (np. `tmfiber-prod`, region Frankfurt):
   - `npx supabase link --project-ref <ref-produkcji>` i `npx supabase db push` – zakłada tabele z `supabase/migrations`;
   - w SQL Editor uruchom tylko `supabase/seed.sql` (ustawienia i kraje). **Nie** uruchamiaj `seed.dev.sql` (dane testowe);
   - Authentication → URL Configuration: *Site URL* = `https://twojadomena.pl`, *Redirect URLs* = `https://twojadomena.pl/**`;
   - Authentication → Emails → SMTP: ustaw własny serwer (np. SMTP Resend), żeby e-maile z rejestracji docierały do klientów.
3. **Vercel**: Add New → Project → wybierz repozytorium → Framework: Next.js (wykrywany sam). Region funkcji `fra1` (Frankfurt) ustawia plik `vercel.json`.
4. **Zmienne środowiskowe** (Vercel → Settings → Environment Variables, środowisko *Production*): wszystkie z `.env.example`
   z wartościami produkcyjnymi: `NEXT_PUBLIC_SITE_URL=https://twojadomena.pl`, klucze Supabase produkcji, klucze Stripe
   `sk_live_…` / `pk_live_…`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`, Fakturownia.
   `E2E_TEST_MODE` **nie** ustawiaj w produkcji.
5. **Domena**: Vercel → Settings → Domains → dodaj `twojadomena.pl` i `www.twojadomena.pl`; u rejestratora domeny ustaw
   rekordy DNS podane przez Vercel. Certyfikat HTTPS Vercel wystawia sam.
6. **Webhook produkcyjny Stripe**: dashboard.stripe.com (tryb *live*) → Developers → Webhooks → Add endpoint:
   - URL: `https://twojadomena.pl/api/stripe/webhook`
   - zdarzenia: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`;
   - skopiuj *Signing secret* (`whsec_…`) do zmiennej `STRIPE_WEBHOOK_SECRET` w Vercel i zrób *Redeploy*.
7. **Resend**: zweryfikuj domenę (rekordy DNS SPF/DKIM) – dopiero wtedy e-maile wychodzą z `EMAIL_FROM`.
8. **Administrator**: załóż konto w sklepie produkcyjnym, potem lokalnie z kluczami **produkcji** w `.env.local`
   (albo poproś programistę) `npm run make-admin -- twoj@email.pl`.
9. **Sprawdzenie**: pulpit panelu (`/pl/admin`) pokazuje brakujące warunki startu. Gdy lista jest pusta, sklep przyjmuje zamówienia.

## Komendy dla programisty

| Komenda | Opis |
| --- | --- |
| `npm run dev` | serwer deweloperski |
| `npm run build` | wersja produkcyjna |
| `npm run start:standalone` | uruchomienie wersji produkcyjnej na dowolnym serwerze Node.js |
| `npm run lint` | kontrola jakości kodu |
| `npm run typecheck` | kontrola typów |
| `npm test` | testy jednostkowe |
| `npm run test:e2e` | testy end-to-end i dostępności (Playwright, port 3200) |
| `npm run make-admin -- email` | nadanie uprawnień administratora |
| `npm run db:types` | typy TypeScript bazy z migracji (bez Dockera) |
| `npm run db:types:remote` | typy z podłączonego projektu Supabase |
| `npm run db:seed:generate` | ponowne wygenerowanie `supabase/seed.sql` |

## Dokumenty
- `docs/admin.md` – obsługa panelu administratora krok po kroku
- `docs/go-live.md` – lista kontrolna przed startem sprzedaży
- `docs/TODO-wlasciciel.md` – dane do uzupełnienia przez właściciela
- `docs/decyzje.md` – decyzje podjęte w trakcie budowy
- `docs/design.md` – wygląd, kolory, kontrast
- `docs/tlumaczenia.md` – terminy do sprawdzenia przez native speakerów
