---
slug: velg-fiberlengde
title: Slik velger du fiberlengde for en drone
description: Slik beregner du nødvendig spolelengde: flyrute i stedet for luftlinje, margin, spolens vekt og demping. Et regneeksempel steg for steg.
updated: 2026-12-13
---

Spolens lengde bestemmer maksimal rekkevidde for en fiberstyrt drone. En for kort spole avslutter flyvningen før målet, en for lang gir unødvendig vekt og kostnad. Slik velger du.

## Steg 1: ruten, ikke luftlinjen

Fiberen rulles ut langs veien dronen faktisk flyr. Til avstanden på kartet kommer:

- omveier rundt hindringer og kursendringer,
- stigninger og høydeendringer,
- sirkling over målpunktet eller observasjon,
- en eventuell returflyvning, hvis den er planlagt.

## Steg 2: margin

Det legges en margin til rutens lengde. Størrelsen avhenger av bruksområde, terreng og operatørens erfaring. Jo mer svingete rute og jo flere manøvrer, desto større margin.

## Steg 3: den korteste spolen som dekker resultatet

Velg den korteste spolen som dekker ruten inkludert margin. [Sammenligningen av spoler](route:/spool-guide) hjelper: når avstanden er lagt inn, viser tabellen den korteste passende spolen og vekten.

## Eksempel

Målet ligger 8 km i luftlinje fra startstedet. Ruten går rundt bebyggelse og er i virkeligheten ca. 9,5 km. Med en margin på 20 %, som er antatt i eksemplet, trengs ca. 11,4 km fiber. Riktig valg er den korteste spolen i katalogen som er lengre enn 11,4 km.

De 20 % er bare et tall i eksemplet, ikke en anbefaling. Riktig margin avhenger av det konkrete bruksområdet.

## Steg 4: sjekk vekten

Spolen er last. Før valget bør du sjekke at dronen kan bære spolen sammen med sky-modulen, og at flytiden rekker for hele ruten. Hver spoles vekt står i [sammenligningen av spoler](route:/spool-guide) og på produktsidene.

## Steg 5: demping og moduler på lengre ruter

Lyset svekkes med avstanden. For G.657A2-fiberen i TMFibers spoler er dempingen typisk 0,185 dB/km ved 1550 nm (maks. 0,25 dB/km). På 30 km gir det typisk ca. 5,6 dB og i verste fall 7,5 dB. Om et bestemt modulpar klarer en slik rute, avhenger av deres optiske parametere, som står i modulspesifikasjonen. For lange ruter, [kontakt oss](route:/contact), så hjelper vi med å velge moduler.

Mer om fiberens parametere: [fiberparametere G.657A2](guide:fibre-parameters). Oversikt over lengder: [spoler på 10, 20, 30 km og lengre](guide:spool-lengths-overview).
