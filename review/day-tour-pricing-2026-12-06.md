# Pricing the 22 day tours with an old single price (6 Dec 2026)

Read-only check. Nothing was written to Autoura or Sanity.

## What I found in Autoura

All 22 tours already have a draft template in Autoura. They are among 139 **inactive** drafts (T2E-DT-… and T2E-PKG-08 to 73) created on **5 Dec 2026**, built from the website text. The drafts carry the page text, but most don't list the right sights, car or activity yet, so Autoura's engine cannot price them correctly.

I ran Autoura's engine on all 22 (read-only):
- **5 gave a figure, but all 5 are wrong.** For example, the helicopter flight came out at €71 per person for 2 travellers because the draft has no helicopter line and adds an Egyptologist the page says isn't included.
- **17 gave no price.** They are missing sights, a car rate or a guide rate.

## Tour by tour

### A. Rates are already in Autoura. I only need to fix the draft (9)

| Tour | Template | What the draft needs |
|---|---|---|
| [Abu Simbel by Car from Aswan](https://travel2egypt.org/abu-simbel-by-car-from-aswan) | ASW-12 | Abu Simbel Temple fee (EGP 822); car ASWAN-TO-ABU-SIMBEL; lunch |
| [Minya Day Tour from Cairo](https://travel2egypt.org/minya-day-tour) | CAI-26 | Beni Hassan, Amarna, Hermopolis, Tuna el-Gebel; car HOTEL-TO-MINYA |
| [Alexandria Day Trip from Cairo](https://travel2egypt.org/private-tour-day-tour-to-alexandria-from-cairo) | CAI-29 | Catacombs, Pompey's Pillar, National Museum, Roman Theatre; car HOTEL-TO-ALEXANDRIA (the draft uses the Cairo city car) |
| [Luxor Hot-Air Balloon](https://travel2egypt.org/skyward-solitude-private-luxor-sunrise-hot-air-balloon-experience) | LXR-18 | Balloon EGP 3,000 per person; transfer only; take out the 4 sights and the guide (the draft lists Karnak, the Valley of the Kings and others) |
| [Luxor by Horse Carriage](https://travel2egypt.org/private-tour-local-market-with-horse-carriage) | LXR-20 | Horse Carriage EGP 600 per carriage (3 seats); take out the guide |
| [Tanoura Show at Wikala El Ghoury](https://travel2egypt.org/sufi-dance-tanoura-show-in-the-wikala-of-el-ghoury) | CAI-24 | Ticket: is "Wikala Of Al-Ghuri" EGP 150 the show ticket? (Q6); evening car; take out the guide |
| [Aswan Felucca Sail with Lunch](https://travel2egypt.org/aswan-felucca-adventure) | ASW-13 | Felucca EGP 700 per boat; lunch; no car (starts at the dock) |
| [Aswan Bird-Watching](https://travel2egypt.org/private-tour-aswan-bird-watching-tour) | ASW-14 | Bird-Watching EGP 3,600 per boat; hotel transfers; take out the Egyptologist |
| [Hurghada to Luxor: Private Transfer](https://travel2egypt.org/private-tour-transfer-from-hurghada-to-luxor) | HRG-19 | Car HURGHADA-LUXOR (EGP 6,500 sedan / 7,250 Hiace); no guide (Q5) |

### B. Red Sea resort → Nile day trips (7)

Autoura has guide rates only in the Nile cities, not in Marsa Alam, Safaga, El Gouna or Hurghada. My plan: the day's city is Luxor, Aswan or Dendera (so a guide from there is priced), and the car is the resort's own day-trip car, as was done for the by-plane tours.

| Tour | Template | Car in Autoura |
|---|---|---|
| [Aswan in a Day from Marsa Alam](https://travel2egypt.org/aswan-city-tour-from-marsa-alam) | RMF-01 | Marsa Alam – Aswan ✓ |
| [Luxor in a Day from Marsa Alam](https://travel2egypt.org/luxor-full-day-excursion-from-marsa-alam) | RMF-08 | Marsa Alam – Luxor ✓ |
| [Cairo by Plane from Marsa Alam](https://travel2egypt.org/marsa-alam-to-cairo-full-day-tour-by-plane) | RMF-03 | Marsa Alam airport ✓ + Cairo AIRPORT-FULL-DAY-AIRPORT ✓; flights excluded |
| [Dendera & Abydos from Safaga](https://travel2egypt.org/dendera-and-abydos-temples-day-tour) | SGA-01 | **none for Safaga** |
| [Safaga to Luxor](https://travel2egypt.org/safaga-to-luxor-full-day-ancient-city-exploration) | SGA-03 | **none for Safaga** |
| [Dendera & Abydos from El Gouna](https://travel2egypt.org/dendera-and-abydos-temples-from-al-gouna) | GOU-01 | **none for El Gouna** |
| [Luxor Day Tour from El Gouna](https://travel2egypt.org/luxor-day-tour-from-al-gouna) | GOU-02 | **none for El Gouna** |

### C. The rate is missing in Autoura (6)

| Tour | Template | Missing |
|---|---|---|
| [Cairo Sky Adventure (helicopter)](https://travel2egypt.org/cairo-sky-adventure) | CAI-20 | Helicopter flight rate (per flight, up to 3 passengers) |
| [Abu Simbel by Plane from Aswan](https://travel2egypt.org/abu-simbel-by-plane-from-aswan) | ASW-09 | Abu Simbel airport ↔ temples transfer (no car rate for Abu Simbel). Flight excluded |
| [Sataya Reef from Marsa Alam](https://travel2egypt.org/sataya-reef-marsa-alam-dolphin-house) | RMF-04 | Sataya boat trip |
| [Semi-Submarine in Marsa Alam](https://travel2egypt.org/semi-submarine-adventure-in-marsa-alam) | RMF-05 | Semi-submarine trip |
| [Nefertari Semi-Submarine with Lunch](https://travel2egypt.org/nefertari-submarine-adventure-and-sunset-dinner-cruise-from-marsa-alam) | RMF-07 | Nefertari trip with lunch |
| [Nefertari Semi-Submarine with Sunset Dinner](https://travel2egypt.org/snorkeling-adventure-on-the-nefertari-submarine) | RMF-06 | Nefertari trip with dinner |

The 4 Marsa Alam water trips have no Marsa Alam guide or day-tour car either (Q4).

## Order of work once answered
1. Fix the drafts in group A (snapshot before every change, as before), then run the engine and show you the 1–8 prices.
2. Map them in `scripts/autoura/sync-group-prices.mjs`, dry run, then apply with your OK.
3. Same for group B, then group C as rates arrive.
