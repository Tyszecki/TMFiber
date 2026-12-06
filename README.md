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

## Komendy dla programisty

| Komenda | Opis |
| --- | --- |
| `npm run dev` | serwer deweloperski |
| `npm run build` | wersja produkcyjna |
| `npm run lint` | kontrola jakości kodu |
| `npm run typecheck` | kontrola typów |
| `npm test` | testy jednostkowe |
| `npm run test:e2e` | testy end-to-end (Playwright) |

## Dokumenty
- `docs/TODO-wlasciciel.md` – dane do uzupełnienia przez właściciela
- `docs/decyzje.md` – decyzje podjęte w trakcie budowy
- `docs/design.md` – wygląd, kolory, kontrast
- `docs/tlumaczenia.md` – terminy do sprawdzenia przez native speakerów
