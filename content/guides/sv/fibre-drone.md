---
slug: fiberoptik-dronare
title: Drönare med fiberoptik: så fungerar styrning via optisk fiber
description: Hur en fiberstyrd drönare fungerar, vad systemet består av samt fördelar och begränsningar med en fiberoptisk länk till en obemannad farkost.
updated: 2026-12-13
---

En drönare som styrs via optisk fiber skickar inte video och kommandon via radio. Länken går genom en tunn glasfiber som rullas ut under flygningen från en spole monterad på drönaren. I fiberns ena ände sitter ombordmodulen, i den andra operatörens markstation.

## Så fungerar det

Elektriska signaler från kameran och radiosändaren omvandlas till ljuspulser. Ljuset går genom en fiberkärna på cirka 9 µm i diameter och kan varken ta sig ut eller störas utifrån. I andra änden omvandlas pulserna tillbaka till en elektrisk signal.

Ett typiskt system består av tre delar:

- **fiberoptisk spole** – lindad fiber i ett hölje med utloppsmunstycke, monterad på drönaren ([jämförelse av spolar](route:/spool-guide)),
- **ombordmodul (sky)** – en optisk sändtagare på drönaren som överför video, data och styrsignaler,
- **markmodul (ground)** – en optisk sändtagare hos operatören, där radiosändare, glasögon eller skärm ansluts.

Mer om utrustningen: [FPV-drönare med fiber – vad som behövs](guide:fpv-fibre-kit).

## De viktigaste fördelarna

- **Okänslig för radiostörningar.** Signalen går genom glas, inte luft. Radiostörning och elektromagnetiska störningar påverkar inte själva länken.
- **Ingen radioutstrålning från länken.** En fiberlänk sänder inga radiovågor och avslöjar därför inte operatörens position.
- **Stabil bild.** Bilden bryts inte bakom terränghinder som vid radio, så länge fibern är hel.
- **Låg fördröjning i länken.** I glas färdas ljuset en kilometer på cirka 5 µs, alltså cirka 0,1 ms på 20 km. Fördröjningen i hela kedjan beror främst på elektronik, kamera och skärm.

## Begränsningar att känna till

- **Räckvidden bestäms av spolens längd.** Drönaren kan inte flyga längre än fibern räcker. Längden väljs för hela rutten, inte fågelvägen – se [hur man väljer fiberlängd](guide:spool-length).
- **Vikt.** Spolen är extra last. Ju längre, desto tyngre, vilket påverkar flygtid och drivlina. Spolarnas vikt och mått finns i [jämförelsen av spolar](route:/spool-guide).
- **Fibern kan gå av.** Vassa kanter, fordon i rörelse eller för hög dragkraft kan bryta fibern och då upphör länken.
- **Spolen är en förbrukningsdel.** Utrullad fiber rullas i praktiken inte upp igen.

Jämförelse av teknikerna: [fiber eller radio](guide:fibre-vs-radio).

## Var används fiberstyrda drönare

Överallt där radio är opålitlig eller oönskad: i miljöer med kraftiga elektromagnetiska störningar, vid inspektion av anläggningar samt inom försvar och utbildning. TMFibers spolar och moduler kvalitetskontrolleras och skickas från Polen av ett polskt företag med momsfaktura, till EU och NATO-länder.

För grossistorder eller ovanliga tillämpningar, skicka en [offertförfrågan](route:/wholesale).
