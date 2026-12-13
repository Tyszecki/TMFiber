---
slug: swiatlowod-do-drona
title: Światłowód do drona: jak działa sterowanie przez światłowód
description: Jak działa dron sterowany przez światłowód, z czego składa się zestaw, jakie są zalety i ograniczenia łączności światłowodowej z bezzałogowcem.
updated: 2026-12-13
---

Dron sterowany przez światłowód nie wysyła obrazu ani poleceń drogą radiową. Łączność biegnie cienkim włóknem szklanym, które w trakcie lotu rozwija się ze szpuli zamontowanej na dronie. Na jednym końcu włókna jest moduł pokładowy, na drugim stacja naziemna operatora.

## Jak to działa

Sygnały elektryczne z kamery i z aparatury sterującej są zamieniane na impulsy światła. Światło biegnie rdzeniem włókna o średnicy około 9 µm i nie ma którędy uciec ani wejść z zewnątrz. Po drugiej stronie impulsy są z powrotem zamieniane na sygnał elektryczny.

Typowy zestaw składa się z trzech elementów:

- **szpula światłowodowa** – nawój włókna w obudowie z dyszą wylotową, mocowany do drona ([porównanie szpul](route:/spool-guide)),
- **moduł pokładowy (sky)** – optyczny nadajnik-odbiornik na dronie, przekazujący wideo, dane i sygnały sterujące,
- **moduł naziemny (ground)** – optyczny nadajnik-odbiornik przy operatorze, do którego podłącza się aparaturę, gogle lub monitor.

Więcej o samym sprzęcie: [dron FPV na światłowodzie – co jest potrzebne](guide:fpv-fibre-kit).

## Najważniejsze zalety

- **Odporność na zakłócenia radiowe.** Sygnał biegnie szkłem, nie powietrzem. Zagłuszanie radiowe i zakłócenia elektromagnetyczne nie mają wpływu na samo łącze.
- **Brak emisji radiowej łącza.** Łącze światłowodowe nie emituje fal radiowych, więc nie zdradza położenia operatora w eterze.
- **Stabilny obraz.** Obraz nie rwie się za przeszkodami terenowymi tak jak przy łączu radiowym, dopóki włókno jest całe.
- **Małe opóźnienie łącza.** Światło w szkle pokonuje kilometr w około 5 µs. Przy 20 km to około 0,1 ms. Opóźnienie całego toru zależy głównie od elektroniki, kamery i ekranu.

## Ograniczenia, o których trzeba pamiętać

- **Zasięg wyznacza długość szpuli.** Dron nie poleci dalej, niż pozwala nawój. Długość dobiera się do całej trasy, nie do odległości w linii prostej – zobacz [jak dobrać długość światłowodu](guide:spool-length).
- **Masa.** Szpula to dodatkowy ładunek. Im dłuższa, tym cięższa, co wpływa na czas lotu i dobór napędu. Masa i wymiary szpul są podane w [porównaniu szpul](route:/spool-guide).
- **Włókno może zostać przerwane.** Ostre krawędzie, ruchome pojazdy czy zbyt duży naciąg mogą zerwać włókno. Wtedy łączność się kończy.
- **Szpula jest elementem eksploatacyjnym.** Rozwinięte włókno w praktyce nie jest nawijane ponownie.

Porównanie obu technologii: [światłowód czy radio](guide:fibre-vs-radio).

## Gdzie stosuje się drony na światłowodzie

Wszędzie tam, gdzie łączność radiowa jest zawodna lub niepożądana: w środowisku silnych zakłóceń elektromagnetycznych, przy inspekcjach obiektów, w zastosowaniach obronnych i szkoleniowych. Szpule i moduły TMFiber są składane w Polsce i sprzedawane przez polską firmę z fakturą VAT, z wysyłką do UE, na Ukrainę i do krajów NATO.

Przy zamówieniach hurtowych lub nietypowych zastosowaniach prosimy o [zapytanie ofertowe](route:/wholesale).
