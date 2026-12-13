---
slug: g657a2-fibre-parameters
title: G.657A2 fibre parameters: what the datasheet numbers mean
description: What the fibre parameters of drone spools mean: G.657A2, 0.25 mm diameter, attenuation in dB/km, tension, temperature range and FC connectors.
updated: 2026-12-13
---

A spool datasheet contains a few numbers that determine how the fibre behaves in flight. Below is a short explanation using TMFiber spools as an example.

## G.657A2 – bend-insensitive fibre

G.657 is the ITU-T standard for single-mode fibres with improved resistance to bending loss. Class A2 allows smaller bend radii than ordinary single-mode fibre. This matters when the fibre pays out quickly from the spool and when the flight direction changes.

## Fibre structure: 9 µm, 125 µm, 250 µm

- **core** – about 9 µm, where the light travels,
- **cladding** – 125 µm, keeps the light in the core,
- **coating** – 250 µm (0.25 mm), protects the glass.

For comparison, a human hair is about 70 µm.

## Attenuation: 0.185 dB/km

Attenuation tells how much the light weakens per kilometre. For TMFiber spools it is typically 0.185 dB/km at 1550 nm, 0.25 dB/km maximum. Example: over 20 km that is typically about 3.7 dB, 5 dB maximum. This value, together with the optical budget of the modules, determines whether the link will work over a given length.

## Tension: 60 N

The tension value given in the datasheet. The fibre is very thin, so jerks, sharp edges and snagging on obstacles should be avoided.

## Temperature range: −40…+85 °C

The temperature range given in the spool datasheet.

## FC/FC connectors

The spools have FC connectors used to connect them to the modules. Before flight it is worth checking that the connectors are clean – dirt increases losses.

## Where to find full data

The full set of parameters for each spool is on the product page and in the PDF datasheet in the [shop](route:/shop) and in [downloadable documents](route:/documents). On choosing length: [how to choose fibre length](guide:spool-length).
