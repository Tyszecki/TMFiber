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
