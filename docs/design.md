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

## Kolory (od 13.12.2026)

Cała strona ma ciemne, grafitowo-czarne tło jak nowa strona główna („Jedna nić. Zero szumu.”).
Akcent złoty (sand) jest taki jak w logo TMFiber, akcent niebieski (signal) to kolor światła w światłowodzie.

| Token | Hex | Zastosowanie |
| --- | --- | --- |
| graphite-950 / 900 | `#07080A` | tło strony, nagłówek, stopka |
| graphite-800 | `#0F1216` | karty, panele, pola |
| graphite-700 | `#252B32` | obramowania, linie |
| signal-600 / 500 / 300 | `#1D4B55` / `#2B7D8C` / `#7FDCEC` | obramowania wyróżnione / najechanie / ikony i znaczniki |
| sand-400 / 300 | `#C8B27A` / `#D9C89D` | przycisk główny, linki, wyróżnienia (złoto logo) |
| bone-100 / 300 | `#E9ECEF` / `#9AA1A9` | tekst / tekst pomocniczy |

## Kontrast (WCAG AA, min. 4,5:1 dla tekstu)

| Tekst | Tło | Kontrast | Wynik |
| --- | --- | --- | --- |
| bone-100 | graphite-900 / 800 | 16,9 / 15,8 | OK |
| bone-300 | graphite-900 / 800 | 7,7 / 7,2 | OK |
| sand-400 | graphite-900 / 800 | 9,6 / 9,0 | OK |
| ink-900 | sand-400 (przycisk główny) | 9,4 | OK |
| ink-900 | paper-50 (dokumenty, e-maile) | 17,2 | OK |
| signal-300 | graphite-900 / 800 | 12,7 / 11,9 | OK |
| warning `#C99A2E` | graphite-900 / 800 | 7,8 / 7,3 | OK |
| success `#6E9A45` | graphite-900 / 800 | 6,1 / 5,7 | OK |
| danger `#C0533A` | graphite-900 / 800 | 4,3 / 4,1 | **nie przechodzi** (tekst: `danger-text`) |
| info `#5B8799` | graphite-900 / 800 | 5,1 / 4,8 | OK |
| success/warning/danger/info | paper-50 | 2,9 / 2,3 / 4,1 / 3,5 | **nie przechodzi** (tekst: warianty `-ink`) |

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
`signal-600` i `graphite-700` to kolory obramowań (nie tekstu).
