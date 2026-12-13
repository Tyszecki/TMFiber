# Poradniki – jak dodać lub poprawić artykuł

Artykuły leżą w `content/guides/{język}/{klucz}.md` (np. `content/guides/pl/spool-length.md`).
Ten sam klucz (nazwa pliku) w każdym języku = ten sam artykuł (Google dostaje powiązania między językami).

Na górze pliku:

```
---
slug: jak-dobrac-dlugosc-swiatlowodu      # adres strony (małe litery, cyfry, myślniki)
title: Jak dobrać długość światłowodu do drona
description: Krótki opis (do ok. 160 znaków), pokazywany w Google pod tytułem.
updated: 2026-12-13                        # data ostatniej zmiany
---
```

Linki wewnętrzne działają we wszystkich językach:

- `[tekst](route:/spool-guide)` – strona sklepu (lista ścieżek w `src/i18n/routing.ts`),
- `[tekst](guide:spool-length)` – inny poradnik (po kluczu).

Nowy artykuł: dodać klucz do `GUIDE_KEYS` w `src/lib/guides/parse.ts` i plik w każdym z 10 języków.
`npm test` sprawdza, czy pliki istnieją, linki prowadzą do istniejących stron i czy nie ma wykrzykników.

Tłumaczenia artykułów (en, uk, de, fr, it, sv, da, nb, fi) przygotowano automatycznie – warto dać je do sprawdzenia
native speakerowi, tak jak resztę tekstów (`docs/tlumaczenia.md`).
