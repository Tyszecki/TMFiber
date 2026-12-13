---
slug: fiberoptikk-drone
title: Drone med fiberoptikk: slik fungerer styring via optisk fiber
description: Hvordan en fiberstyrt drone fungerer, hva systemet består av, og fordeler og begrensninger ved en fiberoptisk forbindelse til et ubemannet fartøy.
updated: 2026-12-13
---

En drone som styres via optisk fiber, sender ikke video og kommandoer over radio. Forbindelsen går gjennom en tynn glassfiber som rulles ut under flyvningen fra en spole montert på dronen. I den ene enden av fiberen sitter ombordmodulen, i den andre operatørens bakkestasjon.

## Slik fungerer det

Elektriske signaler fra kameraet og fjernkontrollen gjøres om til lyspulser. Lyset går gjennom en fiberkjerne på ca. 9 µm i diameter og kan verken slippe ut eller forstyrres utenfra. I den andre enden gjøres pulsene om til et elektrisk signal igjen.

Et typisk system består av tre deler:

- **fiberoptisk spole** – den viklede fiberen i et hus med utløpsdyse, montert på dronen ([sammenligning av spoler](route:/spool-guide)),
- **ombordmodul (sky)** – en optisk transceiver på dronen som overfører video, data og styresignaler,
- **bakkemodul (ground)** – en optisk transceiver hos operatøren, der fjernkontroll, briller eller skjerm kobles til.

Mer om utstyret: [FPV-drone med fiber – hva som trengs](guide:fpv-fibre-kit).

## De viktigste fordelene

- **Upåvirket av radiostøy.** Signalet går gjennom glass, ikke luft. Radiojamming og elektromagnetiske forstyrrelser påvirker ikke selve forbindelsen.
- **Ingen radioutstråling fra forbindelsen.** En fiberforbindelse sender ingen radiobølger og avslører derfor ikke operatørens posisjon.
- **Stabilt bilde.** Bildet faller ikke ut bak terrenghindringer slik som med radio, så lenge fiberen er hel.
- **Lav forsinkelse i forbindelsen.** I glass tilbakelegger lyset en kilometer på ca. 5 µs, altså ca. 0,1 ms på 20 km. Forsinkelsen i hele kjeden avhenger først og fremst av elektronikk, kamera og skjerm.

## Begrensninger man bør kjenne til

- **Rekkevidden bestemmes av spolens lengde.** Dronen kan ikke fly lenger enn fiberen rekker. Lengden velges for hele ruten, ikke avstanden i luftlinje – se [slik velger du fiberlengde](guide:spool-length).
- **Vekt.** Spolen er ekstra last. Jo lengre, desto tyngre, noe som påvirker flytid og fremdrift. Spolenes vekt og mål står i [sammenligningen av spoler](route:/spool-guide).
- **Fiberen kan ryke.** Skarpe kanter, kjøretøy i bevegelse eller for stort strekk kan bryte fiberen, og da opphører forbindelsen.
- **Spolen er en forbruksdel.** Utrullet fiber rulles i praksis ikke opp igjen.

Sammenligning av teknologiene: [fiber eller radio](guide:fibre-vs-radio).

## Hvor brukes fiberstyrte droner

Overalt der radio er upålitelig eller uønsket: i miljøer med kraftige elektromagnetiske forstyrrelser, ved inspeksjon av anlegg og innen forsvar og opplæring. TMFibers spoler og moduler monteres i Polen og selges av et polsk selskap med mva-faktura, levering til EU, Ukraina og NATO-land.

For engrosbestillinger eller spesielle bruksområder, send en [tilbudsforespørsel](route:/wholesale).
