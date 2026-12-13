---
slug: fibre-optique-drone
title: Drone à fibre optique : comment fonctionne le pilotage par fibre
description: Comment fonctionne un drone piloté par fibre optique, de quoi se compose le système, avantages et limites d’une liaison par fibre optique avec un véhicule sans pilote.
updated: 2026-12-13
---

Un drone piloté par fibre optique n’envoie ni vidéo ni commandes par radio. La liaison passe par une fine fibre de verre qui se déroule pendant le vol depuis une bobine montée sur le drone. À une extrémité de la fibre se trouve le module embarqué, à l’autre la station sol de l’opérateur.

## Principe de fonctionnement

Les signaux électriques de la caméra et de la radiocommande sont convertis en impulsions lumineuses. La lumière circule dans un cœur de fibre d’environ 9 µm de diamètre : elle ne peut pas s’en échapper et rien ne peut y entrer de l’extérieur. À l’autre extrémité, les impulsions sont reconverties en signal électrique.

Un système type comprend trois éléments :

- **bobine de fibre optique** – la fibre enroulée dans un boîtier avec buse de sortie, fixée au drone ([comparatif des bobines](route:/spool-guide)),
- **module embarqué (sky)** – émetteur-récepteur optique sur le drone, qui transmet vidéo, données et signaux de commande,
- **module sol (ground)** – émetteur-récepteur optique côté opérateur, auquel se branchent la radiocommande, les lunettes ou le moniteur.

Plus sur l’équipement : [drone FPV à fibre optique – ce qu’il faut](guide:fpv-fibre-kit).

## Principaux avantages

- **Insensible aux perturbations radio.** Le signal passe dans le verre, pas dans l’air. Le brouillage radio et les perturbations électromagnétiques n’agissent pas sur la liaison elle-même.
- **Aucune émission radio de la liaison.** Une liaison par fibre n’émet pas d’ondes radio et ne trahit donc pas la position de l’opérateur.
- **Image stable.** L’image ne se coupe pas derrière les obstacles du terrain comme avec la radio, tant que la fibre est intacte.
- **Faible latence de la liaison.** Dans le verre, la lumière parcourt un kilomètre en environ 5 µs, soit environ 0,1 ms sur 20 km. La latence de toute la chaîne dépend surtout de l’électronique, de la caméra et de l’écran.

## Limites à connaître

- **La portée dépend de la longueur de bobine.** Le drone ne peut pas aller plus loin que la fibre. La longueur se choisit pour tout le trajet, pas pour la distance à vol d’oiseau – voir [comment choisir la longueur de fibre](guide:spool-length).
- **Masse.** La bobine est une charge supplémentaire. Plus elle est longue, plus elle est lourde, ce qui influe sur l’autonomie et la motorisation. Masse et dimensions des bobines figurent dans le [comparatif des bobines](route:/spool-guide).
- **La fibre peut casser.** Arêtes vives, véhicules en mouvement ou tension excessive peuvent la rompre, et la liaison s’arrête.
- **La bobine est un consommable.** La fibre déroulée n’est en pratique pas réenroulée.

Comparaison des deux technologies : [fibre ou radio](guide:fibre-vs-radio).

## Domaines d’utilisation

Partout où la radio est peu fiable ou indésirable : environnements à fortes perturbations électromagnétiques, inspection d’ouvrages, applications de défense et de formation. Les bobines et modules TMFiber sont assemblés en Pologne et vendus par une société polonaise avec facture TVA, livraison dans l’UE, en Ukraine et dans les pays de l’OTAN.

Pour les commandes en gros ou les applications particulières, merci d’envoyer une [demande de devis](route:/wholesale).
