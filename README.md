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

## Komendy dla programisty

| Komenda | Opis |
| --- | --- |
| `npm run dev` | serwer deweloperski |
| `npm run build` | wersja produkcyjna |
| `npm run lint` | kontrola jakości kodu |
| `npm run typecheck` | kontrola typów |
| `npm test` | testy jednostkowe |
| `npm run test:e2e` | testy end-to-end (Playwright) |
| `npm run db:types` | typy TypeScript bazy z migracji (bez Dockera) |
| `npm run db:types:remote` | typy z podłączonego projektu Supabase |
| `npm run db:seed:generate` | ponowne wygenerowanie `supabase/seed.sql` |

## Dokumenty
- `docs/TODO-wlasciciel.md` – dane do uzupełnienia przez właściciela
- `docs/decyzje.md` – decyzje podjęte w trakcie budowy
- `docs/design.md` – wygląd, kolory, kontrast
- `docs/tlumaczenia.md` – terminy do sprawdzenia przez native speakerów
