# Wygląd – styl „Taktyczny”

Tokeny kolorów, fontów i zasady komponentów są zdefiniowane w `src/app/globals.css`
(Tailwind 4, sekcja `@theme`). Domyślna paleta Tailwind jest wyłączona – w kodzie można używać
wyłącznie kolorów z tej listy. Podgląd wszystkich elementów: `http://localhost:3000/pl/styleguide`
(tylko w trybie deweloperskim).

## Fonty
- Oswald 500/600 – nagłówki, nazwy produktów, przyciski główne (wersaliki).
- IBM Plex Sans 400/500/600 – tekst, formularze, nawigacja (16 px, interlinia 1,6).
- IBM Plex Mono 400/500 – ceny, SKU, numery, etykiety techniczne (cyfry tabelaryczne).
- Wszystkie z podzbiorami `latin`, `latin-ext`, `cyrillic`.

## Kontrast (WCAG AA, min. 4,5:1 dla tekstu)

Sprawdzone pary tekst/tło. Kolory bazowe z dokumentu zostały **bez zmian**; tam, gdzie kolor
statusu nie przechodzi jako tekst, dodano osobny wariant tekstowy.

| Tekst | Tło | Kontrast | Wynik |
| --- | --- | --- | --- |
| bone-100 | graphite-900 / 800 / 950 | 12,6 / 10,5 / 14,2 | OK |
| bone-300 | graphite-900 / 800 | 7,6 / 6,3 | OK |
| sand-400 | graphite-900 / 800 | 7,7 / 6,4 | OK |
| ink-900 | sand-400 (przycisk główny) | 7,7 | OK |
| ink-900 | paper-50 (dokumenty, e-maile) | 14,2 | OK |
| olive-300 | graphite-900 / 800 | 6,7 / 5,6 | OK |
| warning `#C99A2E` | graphite-900 / 800 | 6,2 / 5,2 | OK |
| success `#6E9A45` | graphite-800 | 4,05 | **nie przechodzi** |
| danger `#C0533A` | graphite-900 / 800 | 3,5 / 2,9 | **nie przechodzi** |
| info `#5B8799` | graphite-900 / 800 | 4,1 / 3,4 | **nie przechodzi** |
| success/warning/danger/info | paper-50 | 2,9 / 2,3 / 4,1 / 3,5 | **nie przechodzi** |

### Wprowadzone warianty

| Token | Hex | Gdzie | Kontrast |
| --- | --- | --- | --- |
| `success-text` | `#7FAE52` | tekst na ciemnym tle | 6,2 (g900) / 5,1 (g800) |
| `warning-text` | `#C99A2E` | jak bazowy (przechodzi) | 6,2 / 5,2 |
| `danger-text` | `#E3836A` | tekst na ciemnym tle | 5,9 / 4,9 |
| `info-text` | `#7AA6B8` | tekst na ciemnym tle | 6,1 / 5,1 |
| `success-ink` | `#4E7030` | tekst na paper-50 | 5,1 |
| `warning-ink` | `#8A6512` | tekst na paper-50 | 4,7 |
| `danger-ink` | `#A8432C` | tekst na paper-50 | 5,3 |
| `info-ink` | `#3F6878` | tekst na paper-50 | 5,4 |

Kolory bazowe (`success`, `warning`, `danger`, `info`) służą do obramowań, ikon i wypełnień.
`olive-600` i `graphite-700` to kolory obramowań (nie tekstu).
