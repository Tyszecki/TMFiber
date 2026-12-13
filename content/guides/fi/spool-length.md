---
slug: valokuidun-pituuden-valinta
title: Valokuidun pituuden valinta droonille
description: Näin lasketaan tarvittava kelan pituus: lentoreitti linnuntien sijaan, varmuusvara, kelan paino ja vaimennus. Laskuesimerkki vaihe vaiheelta.
updated: 2026-12-13
---

Kelan pituus määrää valokuitudroonin suurimman kantaman. Liian lyhyt kela päättää lennon ennen kohdetta, liian pitkä tuo turhaa painoa ja kustannuksia. Näin valinta tehdään.

## Vaihe 1: reitti, ei linnuntie

Kuitu purkautuu sitä reittiä pitkin, jonka drooni todella lentää. Kartalla näkyvään etäisyyteen lisätään:

- esteiden kiertäminen ja suunnanmuutokset,
- nousut ja korkeudenmuutokset,
- kiertely kohdepisteen yllä tai tarkkailu,
- mahdollinen paluu, jos se on suunniteltu.

## Vaihe 2: varmuusvara

Reitin pituuteen lisätään varmuusvara. Sen suuruus riippuu käyttötarkoituksesta, maastosta ja operaattorin kokemuksesta. Mitä mutkikkaampi reitti ja mitä enemmän liikehdintää, sitä suurempi varmuusvara.

## Vaihe 3: lyhin kela, joka kattaa tuloksen

Valitaan lyhin kela, joka kattaa reitin varmuusvaroineen. Apuna on [kelojen vertailu](route:/spool-guide): kun etäisyys syötetään, taulukko näyttää lyhimmän sopivan kelan ja sen painon.

## Esimerkki

Kohde on linnuntietä 8 km:n päässä lähtöpaikasta. Reitti kiertää rakennuksia ja on todellisuudessa noin 9,5 km. Kun esimerkissä oletetaan 20 %:n varmuusvara, kuitua tarvitaan noin 11,4 km. Sopiva on luettelon lyhin kela, joka on pidempi kuin 11,4 km.

20 % on vain esimerkissä käytetty luku, ei suositus. Oikea varmuusvara riippuu käyttötarkoituksesta.

## Vaihe 4: tarkista paino

Kela on kuormaa. Ennen valintaa on tarkistettava, että drooni jaksaa kantaa kelan ja sky-moduulin ja että lentoaika riittää koko reitille. Jokaisen kelan paino löytyy [kelojen vertailusta](route:/spool-guide) ja tuotesivuilta.

## Vaihe 5: vaimennus ja moduulit pitkillä reiteillä

Valo heikkenee etäisyyden myötä. TMFiberin kelojen G.657A2-kuidun vaimennus on tyypillisesti 0,185 dB/km aallonpituudella 1550 nm (enintään 0,25 dB/km). 30 km:llä se on tyypillisesti noin 5,6 dB ja pahimmassa tapauksessa 7,5 dB. Selviääkö tietty moduulipari tällaisesta reitistä, riippuu niiden optisista ominaisuuksista, jotka on ilmoitettu moduulien erittelyssä. Pitkillä reiteillä pyydämme [ottamaan yhteyttä](route:/contact), niin autamme moduulien valinnassa.

Lisää kuidun parametreista: [valokuidun parametrit G.657A2](guide:fibre-parameters). Pituuksien yleiskatsaus: [10, 20, 30 km:n ja pidemmät kelat](guide:spool-lengths-overview).
