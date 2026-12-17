---
slug: glasfaser-drohne
title: Glasfaser-Drohne: So funktioniert die Steuerung über Glasfaser
description: Wie eine über Glasfaser gesteuerte Drohne funktioniert, woraus das System besteht und welche Vor- und Nachteile eine Glasfaserverbindung zum unbemannten Fahrzeug hat.
updated: 2026-12-13
---

Eine über Glasfaser gesteuerte Drohne überträgt Bild und Steuerbefehle nicht per Funk. Die Verbindung läuft über eine dünne Glasfaser, die sich während des Flugs von einer an der Drohne montierten Spule abwickelt. An einem Ende der Faser sitzt das Bordmodul, am anderen die Bodenstation des Piloten.

## Funktionsprinzip

Elektrische Signale von Kamera und Fernsteuerung werden in Lichtimpulse umgewandelt. Das Licht läuft durch einen Faserkern von etwa 9 µm Durchmesser und kann weder austreten noch von außen gestört werden. Am anderen Ende werden die Impulse wieder in ein elektrisches Signal umgewandelt.

Ein typisches System besteht aus drei Teilen:

- **Glasfaserspule** – die aufgewickelte Faser in einem Gehäuse mit Austrittsdüse, an der Drohne montiert ([Spulenvergleich](route:/spool-guide)),
- **Bordmodul (sky)** – optischer Transceiver an der Drohne, überträgt Video, Daten und Steuersignale,
- **Bodenmodul (ground)** – optischer Transceiver beim Piloten, an den Fernsteuerung, Brille oder Monitor angeschlossen werden.

Mehr zur Ausrüstung: [FPV-Drohne mit Glasfaser – was man braucht](guide:fpv-fibre-kit).

## Die wichtigsten Vorteile

- **Unempfindlich gegen Funkstörungen.** Das Signal läuft durch Glas, nicht durch die Luft. Funkstörsender und elektromagnetische Störungen wirken nicht auf die Verbindung selbst.
- **Keine Funkabstrahlung der Verbindung.** Eine Glasfaserverbindung sendet keine Funkwellen und verrät so nicht die Position des Piloten.
- **Stabiles Bild.** Das Bild bricht hinter Geländehindernissen nicht ab wie bei Funk, solange die Faser intakt ist.
- **Geringe Latenz der Verbindung.** Licht legt in Glas einen Kilometer in etwa 5 µs zurück, bei 20 km sind das etwa 0,1 ms. Die Latenz der gesamten Kette hängt vor allem von Elektronik, Kamera und Bildschirm ab.

## Grenzen, die man kennen sollte

- **Die Reichweite bestimmt die Spulenlänge.** Die Drohne fliegt nicht weiter, als die Faser reicht. Die Länge wird für die ganze Route gewählt, nicht für die Luftlinie – siehe [Glasfaserlänge richtig wählen](guide:spool-length).
- **Gewicht.** Die Spule ist zusätzliche Nutzlast. Je länger, desto schwerer – das beeinflusst Flugzeit und Antrieb. Gewicht und Maße der Spulen stehen im [Spulenvergleich](route:/spool-guide).
- **Die Faser kann reißen.** Scharfe Kanten, fahrende Fahrzeuge oder zu hohe Zugkraft können die Faser durchtrennen. Dann endet die Verbindung.
- **Die Spule ist ein Verbrauchsteil.** Abgewickelte Faser wird in der Praxis nicht wieder aufgewickelt.

Vergleich beider Technologien: [Glasfaser oder Funk](guide:fibre-vs-radio).

## Einsatzbereiche

Überall dort, wo Funk unzuverlässig oder unerwünscht ist: bei starken elektromagnetischen Störungen, bei der Inspektion von Anlagen sowie in Verteidigung und Ausbildung. TMFiber-Spulen und -Module durchlaufen eine Qualitätskontrolle und werden von einem polnischen Unternehmen mit Rechnung inkl. MwSt. aus Polen versandt, in die EU und NATO-Staaten.

Für Großbestellungen oder besondere Anwendungen bitten wir um eine [Angebotsanfrage](route:/wholesale).
