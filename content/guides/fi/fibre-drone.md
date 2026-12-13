---
slug: valokuitu-drooniin
title: Valokuitudrooni: näin valokuituohjaus toimii
description: Miten valokuidulla ohjattu drooni toimii, mistä järjestelmä koostuu sekä valokuituyhteyden edut ja rajoitukset miehittämättömän aluksen ohjauksessa.
updated: 2026-12-13
---

Valokuidulla ohjattu drooni ei lähetä videokuvaa eikä komentoja radioteitse. Yhteys kulkee ohuessa lasikuidussa, joka purkautuu lennon aikana droonin kelasta. Kuidun toisessa päässä on droonin moduuli, toisessa operaattorin maa-asema.

## Näin se toimii

Kameran ja radio-ohjaimen sähköiset signaalit muunnetaan valopulsseiksi. Valo kulkee halkaisijaltaan noin 9 µm:n kuidun ytimessä, eikä se pääse ulos eikä ulkopuolelta pääse mitään sisään. Toisessa päässä pulssit muunnetaan takaisin sähköiseksi signaaliksi.

Tyypillinen järjestelmä koostuu kolmesta osasta:

- **valokuitukela** – kotelossa oleva kuitukerä ja ulostulosuutin, kiinnitetään drooniin ([kelojen vertailu](route:/spool-guide)),
- **droonin moduuli (sky)** – droonissa oleva optinen lähetin-vastaanotin, joka siirtää videon, datan ja ohjaussignaalit,
- **maamoduuli (ground)** – operaattorin optinen lähetin-vastaanotin, johon kytketään radio-ohjain, lasit tai näyttö.

Lisää laitteista: [FPV-drooni valokuidulla – mitä tarvitaan](guide:fpv-fibre-kit).

## Tärkeimmät edut

- **Radiohäiriöt eivät vaikuta.** Signaali kulkee lasissa, ei ilmassa. Radiohäirintä ja sähkömagneettiset häiriöt eivät vaikuta itse yhteyteen.
- **Yhteys ei säteile radioaaltoja.** Valokuituyhteys ei lähetä radioaaltoja eikä siten paljasta operaattorin sijaintia.
- **Vakaa kuva.** Kuva ei katkea maaston esteiden takana kuten radioyhteydellä, kunhan kuitu on ehjä.
- **Yhteyden pieni viive.** Lasissa valo kulkee kilometrin noin 5 µs:ssa, eli 20 km:llä noin 0,1 ms. Koko ketjun viive riippuu lähinnä elektroniikasta, kamerasta ja näytöstä.

## Rajoitukset, jotka on hyvä tietää

- **Kantaman määrää kelan pituus.** Drooni ei voi lentää kauemmas kuin kuitu riittää. Pituus valitaan koko reitille, ei linnuntien etäisyydelle – katso [valokuidun pituuden valinta](guide:spool-length).
- **Paino.** Kela on lisäkuorma. Mitä pidempi, sitä painavampi, mikä vaikuttaa lentoaikaan ja voimalinjan valintaan. Kelojen paino ja mitat löytyvät [kelojen vertailusta](route:/spool-guide).
- **Kuitu voi katketa.** Terävät reunat, liikkuvat ajoneuvot tai liian suuri veto voivat katkaista kuidun, jolloin yhteys päättyy.
- **Kela on kulutusosa.** Purettua kuitua ei käytännössä kelata uudelleen.

Tekniikoiden vertailu: [valokuitu vai radio](guide:fibre-vs-radio).

## Missä valokuitudrooneja käytetään

Kaikkialla, missä radioyhteys on epäluotettava tai ei-toivottu: voimakkaiden sähkömagneettisten häiriöiden ympäristöissä, rakenteiden tarkastuksissa sekä puolustus- ja koulutuskäytössä. TMFiberin kelat ja moduulit kootaan Puolassa, ja niitä myy puolalainen yritys ALV-laskulla, toimitus EU:hun, Ukrainaan ja Nato-maihin.

Tukkutilauksissa tai erityisissä käyttökohteissa pyydämme lähettämään [tarjouspyynnön](route:/wholesale).
