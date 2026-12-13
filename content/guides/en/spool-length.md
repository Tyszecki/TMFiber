---
slug: how-to-choose-fibre-length
title: How to choose fibre length for a drone
description: How to work out the spool length you need: flight route instead of straight-line distance, margin, spool weight and attenuation. A step-by-step example.
updated: 2026-12-13
---

Spool length sets the maximum range of a fibre-optic drone. A spool that is too short ends the flight before the target. One that is too long means unnecessary weight and cost. Here is a simple way to choose.

## Step 1: route, not straight-line distance

The fibre pays out along the path the drone actually flies. Add to the map distance:

- detours around obstacles and changes of heading,
- climbs and altitude changes,
- loitering over the target point or observation,
- a return leg, if planned.

## Step 2: margin

Add a margin to the route length. How much depends on the application, terrain and operator experience. The more winding the route and the more manoeuvres, the larger the margin.

## Step 3: the shortest spool that covers the result

Choose the shortest spool that covers the route including the margin. The [spool comparison](route:/spool-guide) helps here: enter the distance and the table shows the shortest matching spool and its weight.

## Example

The target is 8 km from the launch point in a straight line. The route avoids buildings, so it is actually about 9.5 km. Assuming a 20% margin for the sake of the example, about 11.4 km of fibre is needed. The right choice is the shortest spool in the catalogue that is longer than 11.4 km.

The 20% margin is only a figure used in this example, not a recommendation. The right margin depends on the specific application.

## Step 4: check the weight

The spool is payload. Before choosing, check that the drone can carry the spool together with the sky module and that flight time is enough for the whole route. The weight of each spool is listed in the [spool comparison](route:/spool-guide) and on the product pages.

## Step 5: attenuation and modules on longer routes

Light weakens with distance. For the G.657A2 fibre in TMFiber spools, attenuation is typically 0.185 dB/km at 1550 nm (0.25 dB/km maximum). Over 30 km that is typically about 5.6 dB, and 7.5 dB in the worst case. Whether a given pair of modules can handle such a route depends on their optical parameters, listed in the module specification. For long routes please [contact us](route:/contact) and we will help choose the modules.

More on fibre parameters: [G.657A2 fibre parameters](guide:fibre-parameters). Overview of lengths: [10, 20, 30 km spools and longer](guide:spool-lengths-overview).
