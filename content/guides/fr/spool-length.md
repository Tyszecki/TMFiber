---
slug: choisir-longueur-fibre
title: Comment choisir la longueur de fibre pour un drone
description: Calculer la longueur de bobine nécessaire : trajet de vol plutôt que distance à vol d’oiseau, marge, masse de la bobine et atténuation. Exemple de calcul étape par étape.
updated: 2026-12-13
---

La longueur de la bobine fixe la portée maximale d’un drone à fibre optique. Trop courte, elle arrête le vol avant l’objectif ; trop longue, elle ajoute masse et coût inutiles. Voici une méthode simple.

## Étape 1 : le trajet, pas la distance à vol d’oiseau

La fibre se déroule le long du chemin réellement parcouru. À la distance sur la carte, il faut ajouter :

- les contournements d’obstacles et changements de cap,
- les montées et changements d’altitude,
- les orbites au-dessus du point visé ou l’observation,
- un éventuel retour, s’il est prévu.

## Étape 2 : la marge

On ajoute une marge à la longueur du trajet. Elle dépend de l’application, du terrain et de l’expérience de l’opérateur. Plus le trajet est sinueux et les manœuvres nombreuses, plus la marge est grande.

## Étape 3 : la bobine la plus courte qui couvre le résultat

On choisit la bobine la plus courte couvrant le trajet marge comprise. Le [comparatif des bobines](route:/spool-guide) aide : après saisie de la distance, le tableau indique la bobine adaptée la plus courte et sa masse.

## Exemple

L’objectif est à 8 km du point de départ à vol d’oiseau. Le trajet contourne des bâtiments et mesure en réalité environ 9,5 km. Avec une marge de 20 % retenue pour l’exemple, il faut environ 11,4 km de fibre. Convient la bobine la plus courte du catalogue dépassant 11,4 km.

Ces 20 % ne sont qu’un chiffre d’exemple, pas une recommandation. La bonne marge dépend de l’application.

## Étape 4 : vérifier la masse

La bobine est une charge utile. Avant de choisir, vérifier que le drone peut la porter avec le module sky et que l’autonomie suffit pour tout le trajet. La masse de chaque bobine figure dans le [comparatif des bobines](route:/spool-guide) et sur les fiches produits.

## Étape 5 : atténuation et modules sur les longs trajets

La lumière s’affaiblit avec la distance. Pour la fibre G.657A2 des bobines TMFiber, l’atténuation est typiquement de 0,185 dB/km à 1550 nm (0,25 dB/km au maximum). Sur 30 km, cela donne typiquement environ 5,6 dB, et 7,5 dB dans le pire des cas. La capacité d’une paire de modules à couvrir un tel trajet dépend de leurs paramètres optiques, indiqués dans leur spécification. Pour les longs trajets, merci de nous [contacter](route:/contact) : nous aidons à choisir les modules.

Plus sur les paramètres : [paramètres de la fibre G.657A2](guide:fibre-parameters). Vue d’ensemble des longueurs : [bobines de 10, 20, 30 km et plus](guide:spool-lengths-overview).
