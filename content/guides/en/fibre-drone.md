---
slug: fibre-optic-drone
title: Fibre-optic drone: how control over optical fibre works
description: How a fibre-optic controlled drone works, what the system consists of, and the advantages and limitations of a fibre-optic link to an unmanned vehicle.
updated: 2026-12-13
---

A fibre-optic controlled drone does not send video or commands over radio. The link runs through a thin glass fibre that unwinds during flight from a spool mounted on the drone. At one end of the fibre is the onboard module, at the other the operator's ground station.

## How it works

Electrical signals from the camera and the radio controller are converted into pulses of light. The light travels through a fibre core about 9 µm in diameter and has no way to escape, nor can anything enter from outside. At the other end the pulses are converted back into an electrical signal.

A typical system consists of three parts:

- **fibre-optic spool** – the wound fibre in a housing with an exit nozzle, mounted on the drone ([spool comparison](route:/spool-guide)),
- **onboard module (sky)** – an optical transceiver on the drone that carries video, data and control signals,
- **ground module (ground)** – an optical transceiver at the operator, connected to the radio controller, goggles or monitor.

More about the equipment: [FPV drone on fibre – what you need](guide:fpv-fibre-kit).

## Main advantages

- **Immune to radio interference.** The signal travels through glass, not air. Radio jamming and electromagnetic interference do not affect the link itself.
- **No radio emission from the link.** A fibre-optic link emits no radio waves, so it does not reveal the operator's position on the airwaves.
- **Stable video.** The picture does not break up behind terrain obstacles as it does with a radio link, as long as the fibre is intact.
- **Low link latency.** Light in glass covers one kilometre in about 5 µs. Over 20 km that is about 0.1 ms. The latency of the whole chain depends mainly on the electronics, camera and screen.

## Limitations to keep in mind

- **Range is set by spool length.** The drone cannot fly further than the fibre allows. Length is chosen for the whole route, not the straight-line distance – see [how to choose fibre length](guide:spool-length).
- **Weight.** The spool is extra payload. The longer it is, the heavier, which affects flight time and choice of power system. Spool weights and dimensions are listed in the [spool comparison](route:/spool-guide).
- **The fibre can break.** Sharp edges, moving vehicles or excessive tension can break the fibre, and then the link ends.
- **The spool is a consumable.** Unwound fibre is in practice not rewound.

Comparison of both technologies: [fibre or radio](guide:fibre-vs-radio).

## Where fibre-optic drones are used

Wherever a radio link is unreliable or undesirable: in environments with strong electromagnetic interference, for inspecting structures, and in defence and training applications. TMFiber spools and modules undergo quality control and are dispatched from Poland by a Polish company with a VAT invoice, to the EU and NATO countries.

For wholesale orders or unusual applications, please send a [request for quote](route:/wholesale).
