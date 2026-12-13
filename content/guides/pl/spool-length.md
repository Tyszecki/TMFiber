---
slug: jak-dobrac-dlugosc-swiatlowodu
title: Jak dobrać długość światłowodu do drona
description: Jak policzyć potrzebną długość szpuli światłowodowej: trasa lotu zamiast odległości w linii prostej, zapas, masa szpuli i tłumienie. Przykład obliczenia krok po kroku.
updated: 2026-12-13
---

Długość szpuli wyznacza maksymalny zasięg drona na światłowodzie. Zbyt krótka szpula kończy lot przed celem. Zbyt długa to niepotrzebna masa i koszt. Poniżej prosty sposób doboru.

## Krok 1: trasa, nie odległość w linii prostej

Włókno rozwija się wzdłuż drogi, którą faktycznie przeleci dron. Do odległości na mapie trzeba doliczyć:

- omijanie przeszkód i zmiany kursu,
- wznoszenie i zmiany wysokości,
- krążenie nad punktem docelowym lub obserwację,
- ewentualny powrót, jeśli jest planowany.

## Krok 2: zapas

Do długości trasy dolicza się zapas. Jego wielkość zależy od zastosowania, terenu i doświadczenia operatora. Im bardziej kręta trasa i im więcej manewrów, tym większy zapas.

## Krok 3: najkrótsza szpula, która pokrywa wynik

Wybiera się najkrótszą szpulę, która pokrywa trasę razem z zapasem. Tu pomaga [porównanie szpul](route:/spool-guide): po wpisaniu odległości tabela wskaże najkrótszą pasującą szpulę wraz z jej masą.

## Przykład

Cel jest 8 km od miejsca startu w linii prostej. Trasa omija zabudowę, więc faktycznie ma około 9,5 km. Przyjmując na potrzeby przykładu zapas 20%, potrzeba około 11,4 km włókna. Pasuje najkrótsza szpula dłuższa niż 11,4 km dostępna w katalogu.

Zapas 20% to tylko liczba przyjęta w przykładzie, a nie zalecenie. Właściwy zapas zależy od konkretnego zastosowania.

## Krok 4: sprawdzić masę

Szpula to ładunek drona. Przed wyborem trzeba sprawdzić, czy dron przeniesie szpulę razem z modułem sky i czy czas lotu wystarczy na całą trasę. Masa każdej szpuli jest podana w [porównaniu szpul](route:/spool-guide) i na stronach produktów.

## Krok 5: tłumienie i moduły na dłuższych trasach

Światło słabnie wraz z odległością. Dla włókna G.657A2 w szpulach TMFiber tłumienie wynosi typowo 0,185 dB/km przy 1550 nm (maksymalnie 0,25 dB/km). Na 30 km daje to typowo około 5,6 dB, a w najgorszym przypadku 7,5 dB. Czy dany zestaw modułów obsłuży taką trasę, zależy od ich parametrów optycznych – są podane w specyfikacji modułów. Przy długich trasach prosimy o [kontakt](route:/contact), pomożemy dobrać moduły.

Więcej o parametrach włókna: [parametry światłowodu G.657A2](guide:fibre-parameters). Przegląd długości: [szpule 10, 20, 30 km i dłuższe](guide:spool-lengths-overview).
