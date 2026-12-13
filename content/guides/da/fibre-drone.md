---
slug: fiberoptik-drone
title: Drone med fiberoptik: sådan fungerer styring via optisk fiber
description: Hvordan en fiberstyret drone fungerer, hvad systemet består af samt fordele og begrænsninger ved en fiberoptisk forbindelse til et ubemandet fartøj.
updated: 2026-12-13
---

En drone, der styres via optisk fiber, sender ikke video og kommandoer via radio. Forbindelsen går gennem en tynd glasfiber, der rulles ud under flyvningen fra en spole monteret på dronen. I fiberens ene ende sidder ombordmodulet, i den anden operatørens jordstation.

## Sådan fungerer det

Elektriske signaler fra kameraet og fjernbetjeningen omdannes til lysimpulser. Lyset bevæger sig gennem en fiberkerne på ca. 9 µm i diameter og kan hverken slippe ud eller forstyrres udefra. I den anden ende omdannes impulserne tilbage til et elektrisk signal.

Et typisk system består af tre dele:

- **fiberoptisk spole** – den viklede fiber i et hus med udløbsdyse, monteret på dronen ([sammenligning af spoler](route:/spool-guide)),
- **ombordmodul (sky)** – en optisk transceiver på dronen, der overfører video, data og styresignaler,
- **jordmodul (ground)** – en optisk transceiver hos operatøren, hvor fjernbetjening, briller eller skærm tilsluttes.

Mere om udstyret: [FPV-drone med fiber – hvad der skal til](guide:fpv-fibre-kit).

## De vigtigste fordele

- **Upåvirket af radiostøj.** Signalet går gennem glas, ikke luft. Radiojamming og elektromagnetiske forstyrrelser påvirker ikke selve forbindelsen.
- **Ingen radioudstråling fra forbindelsen.** En fiberforbindelse udsender ingen radiobølger og afslører derfor ikke operatørens position.
- **Stabilt billede.** Billedet falder ikke ud bag terrænforhindringer som ved radio, så længe fiberen er intakt.
- **Lav forsinkelse i forbindelsen.** I glas tilbagelægger lyset en kilometer på ca. 5 µs, dvs. ca. 0,1 ms på 20 km. Forsinkelsen i hele kæden afhænger primært af elektronik, kamera og skærm.

## Begrænsninger, man skal kende

- **Rækkevidden bestemmes af spolens længde.** Dronen kan ikke flyve længere, end fiberen rækker. Længden vælges til hele ruten, ikke afstanden i lige linje – se [sådan vælger man fiberlængde](guide:spool-length).
- **Vægt.** Spolen er ekstra last. Jo længere, jo tungere, hvilket påvirker flyvetid og fremdrift. Spolernes vægt og mål står i [sammenligningen af spoler](route:/spool-guide).
- **Fiberen kan knække.** Skarpe kanter, køretøjer i bevægelse eller for stort træk kan bryde fiberen, og så ophører forbindelsen.
- **Spolen er en forbrugsdel.** Udrullet fiber rulles i praksis ikke op igen.

Sammenligning af teknologierne: [fiber eller radio](guide:fibre-vs-radio).

## Hvor bruges fiberstyrede droner

Overalt hvor radio er upålidelig eller uønsket: i miljøer med kraftige elektromagnetiske forstyrrelser, ved inspektion af anlæg samt inden for forsvar og uddannelse. TMFibers spoler og moduler samles i Polen og sælges af en polsk virksomhed med momsfaktura, levering til EU, Ukraine og NATO-lande.

Ved engrosordrer eller særlige anvendelser bedes du sende en [tilbudsforespørgsel](route:/wholesale).
