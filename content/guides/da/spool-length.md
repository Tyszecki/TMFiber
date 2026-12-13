---
slug: vaelg-fiberlaengde
title: Sådan vælger man fiberlængde til en drone
description: Sådan beregnes den nødvendige spolelængde: flyverute i stedet for lige linje, margin, spolens vægt og dæmpning. Et regneeksempel trin for trin.
updated: 2026-12-13
---

Spolens længde bestemmer den maksimale rækkevidde for en fiberstyret drone. En for kort spole afslutter flyvningen før målet, en for lang betyder unødig vægt og pris. Sådan vælger man.

## Trin 1: ruten, ikke den lige linje

Fiberen rulles ud langs den vej, dronen faktisk flyver. Til afstanden på kortet lægges:

- omveje uden om forhindringer og kursændringer,
- stigninger og højdeændringer,
- cirkling over målpunktet eller observation,
- en eventuel returflyvning, hvis den er planlagt.

## Trin 2: margin

Der lægges en margin til rutens længde. Størrelsen afhænger af anvendelse, terræn og operatørens erfaring. Jo mere snoet rute og jo flere manøvrer, desto større margin.

## Trin 3: den korteste spole, der dækker resultatet

Vælg den korteste spole, der dækker ruten inklusive margin. [Sammenligningen af spoler](route:/spool-guide) hjælper: når afstanden indtastes, viser tabellen den korteste passende spole og dens vægt.

## Eksempel

Målet ligger 8 km i lige linje fra startstedet. Ruten går uden om bebyggelse og er i virkeligheden ca. 9,5 km. Med en margin på 20 %, som er antaget i eksemplet, skal der bruges ca. 11,4 km fiber. Det rigtige valg er den korteste spole i kataloget, der er længere end 11,4 km.

De 20 % er kun et tal i eksemplet, ikke en anbefaling. Den rigtige margin afhænger af den konkrete anvendelse.

## Trin 4: tjek vægten

Spolen er last. Før valget skal man tjekke, at dronen kan bære spolen sammen med sky-modulet, og at flyvetiden rækker til hele ruten. Hver spoles vægt står i [sammenligningen af spoler](route:/spool-guide) og på produktsiderne.

## Trin 5: dæmpning og moduler på længere ruter

Lyset svækkes med afstanden. For G.657A2-fiberen i TMFibers spoler er dæmpningen typisk 0,185 dB/km ved 1550 nm (højst 0,25 dB/km). På 30 km giver det typisk ca. 5,6 dB og i værste fald 7,5 dB. Om et bestemt modulpar kan klare sådan en rute, afhænger af deres optiske parametre, som står i modulspecifikationen. Ved lange ruter bedes du [kontakte os](route:/contact), så hjælper vi med at vælge moduler.

Mere om fiberens parametre: [fiberparametre G.657A2](guide:fibre-parameters). Oversigt over længder: [spoler på 10, 20, 30 km og længere](guide:spool-lengths-overview).
