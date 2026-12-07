# Find my Egypt: every route the quiz can suggest

42 routes. Written by `scripts/planner-quiz-routes.ts` from `src/lib/planner/quiz.ts`; don’t edit by hand.

How a route is chosen:

- Only routes of the chosen length are considered.
- It picks the one that matches the most interests. The first interest chosen counts a little more.
- May to September: no Siwa, Bahariya or Fayoum, and the visitor is told why.
- A first visit of 6 days or more always includes Cairo.
- Relaxed prefers fewer hotels; full prefers more places.
- Families are steered away from Siwa, Bahariya and St Catherine, but can still get them.
- "Simple and local" leans towards Siwa, Fayoum and Dahab. "Luxury" leans towards a Nile cruise.
- St Catherine is less likely from December to February.
- No route uses the Bahariya–Siwa permit road. Every route ends at an airport.

## 3-5 days

| # | Name | Route | Days | Matches | Better for |
|---|---|---|---|---|---|
| Q1 | Cairo and Luxor | Cairo & Giza 2n → Luxor 2n | 5 | Temples and tombs, Museums | First visit |
| Q2 | Cairo without rushing | Cairo & Giza 4n | 5 | Temples and tombs, Museums, Food and markets, Everyday life and villages, Slow days | Anyone |
| Q3 | Alexandria and Cairo | Alexandria 1n → Cairo & Giza 3n | 5 | Museums, Food and markets, Everyday life and villages | Anyone |
| Q4 | Fayoum and Cairo | Fayoum 1n → Cairo & Giza 3n | 5 | Desert and stars, Everyday life and villages, Temples and tombs, Hiking and adventure | Anyone |
| Q5 | Fayoum, the White Desert and Cairo | Fayoum 1n → Bahariya & White Desert 1n → Cairo & Giza 2n | 5 | Desert and stars, Hiking and adventure | Anyone |
| Q6 | A short Nile cruise | Aswan 1n → *Nile cruise 3n* → Luxor (no hotel night) | 5 | Sailing on the Nile, Temples and tombs, Slow days | Anyone |
| Q7 | Luxor and Aswan | Luxor 2n → Aswan 2n | 5 | Temples and tombs, Everyday life and villages, Food and markets, Museums | Returning |
| Q8 | A few days on the Red Sea | Hurghada 4n | 5 | Beach and rest, Diving and snorkelling, Slow days | Anyone |
| Q9 | Dahab and Sharm | Dahab 2n → Sharm El Sheikh 2n | 5 | Diving and snorkelling, Beach and rest, Everyday life and villages, Slow days | Returning |
| Q10 | St Catherine and the Red Sea | St Catherine 1n → Sharm El Sheikh 3n | 5 | Hiking and adventure, Diving and snorkelling | Returning |

## 6-9 days

| # | Name | Route | Days | Matches | Better for |
|---|---|---|---|---|---|
| Q11 | Cairo and a Nile cruise | Cairo & Giza 3n → Aswan 1n → *Nile cruise 3n* → Luxor 1n | 9 | Temples and tombs, Sailing on the Nile, Museums, Slow days | First visit |
| Q12 | Cairo, Abu Simbel and a Nile cruise | Cairo & Giza 2n → Aswan 2n → Abu Simbel (day trip) → *Nile cruise 3n* → Luxor 1n | 9 | Temples and tombs, Sailing on the Nile, Everyday life and villages | First visit |
| Q13 | Cairo, Luxor and Aswan by road | Cairo & Giza 3n → Luxor 3n → Aswan 2n | 9 | Temples and tombs, Museums, Food and markets, Everyday life and villages | Anyone |
| Q14 | Cairo, Luxor and the Red Sea | Cairo & Giza 3n → Luxor 2n → Hurghada 3n | 9 | Temples and tombs, Museums, Beach and rest, Diving and snorkelling | Anyone |
| Q15 | Cairo and the Red Sea | Cairo & Giza 3n → Hurghada 4n | 8 | Museums, Food and markets, Beach and rest, Diving and snorkelling, Slow days | Anyone |
| Q16 | Fayoum, Cairo and Luxor | Fayoum 1n → Cairo & Giza 3n → Luxor 3n | 8 | Desert and stars, Temples and tombs, Museums, Everyday life and villages | Anyone |
| Q17 | Fayoum, the White Desert and Cairo | Fayoum 1n → Bahariya & White Desert 2n → Cairo & Giza 3n | 7 | Desert and stars, Hiking and adventure, Museums, Food and markets | Anyone |
| Q18 | Siwa and the north coast | Alexandria 2n → Siwa 3n → El Alamein 1n → Cairo & Giza 2n | 9 | Desert and stars, Everyday life and villages, Slow days, Food and markets | Returning |
| Q19 | Cairo and Sinai | Cairo & Giza 2n → Dahab 3n → St Catherine 1n → Sharm El Sheikh 2n | 9 | Hiking and adventure, Diving and snorkelling, Beach and rest | Anyone |
| Q20 | Cairo and the quieter Red Sea | Cairo & Giza 2n → Marsa Alam 5n | 8 | Diving and snorkelling, Beach and rest, Slow days | Returning |
| Q21 | Alexandria and Cairo | Alexandria 2n → Cairo & Giza 4n | 7 | Museums, Food and markets, Everyday life and villages, Slow days | Anyone |
| Q22 | Upper Egypt and the sea | Luxor 2n → Aswan 2n → Marsa Alam 4n | 9 | Temples and tombs, Everyday life and villages, Diving and snorkelling, Beach and rest | Returning |
| Q23 | Abydos, Dendera and a Nile cruise | Luxor 3n → Abydos & Dendera (day trip) → *Nile cruise 4n* → Aswan 1n | 9 | Temples and tombs, Sailing on the Nile, Slow days | Returning |

## 10-14 days

| # | Name | Route | Days | Matches | Better for |
|---|---|---|---|---|---|
| Q24 | Cairo, Abu Simbel and a Nile cruise | Cairo & Giza 3n → Aswan 2n → Abu Simbel (day trip) → *Nile cruise 3n* → Luxor 2n | 11 | Temples and tombs, Sailing on the Nile, Museums, Everyday life and villages, Slow days | First visit |
| Q25 | The Nile, then the Red Sea | Cairo & Giza 3n → Aswan 1n → *Nile cruise 3n* → Luxor 1n → Hurghada 4n | 13 | Temples and tombs, Sailing on the Nile, Museums, Beach and rest, Diving and snorkelling, Slow days | Anyone |
| Q26 | Alexandria, Cairo and a Nile cruise | Alexandria 1n → Cairo & Giza 3n → Aswan 2n → *Nile cruise 3n* → Luxor 2n | 12 | Temples and tombs, Sailing on the Nile, Museums, Food and markets, Everyday life and villages | Anyone |
| Q27 | The White Desert and the Nile | Fayoum 1n → Bahariya & White Desert 1n → Cairo & Giza 3n → Aswan 1n → *Nile cruise 3n* → Luxor 2n | 12 | Desert and stars, Temples and tombs, Sailing on the Nile, Museums, Hiking and adventure | Anyone |
| Q28 | Siwa, Cairo and Luxor | Alexandria 2n → Siwa 3n → El Alamein 1n → Cairo & Giza 3n → Luxor 3n | 13 | Desert and stars, Temples and tombs, Museums, Food and markets, Everyday life and villages | Returning |
| Q29 | Cairo, Luxor and Sinai | Cairo & Giza 3n → Luxor 3n → Dahab 3n → St Catherine 1n → Sharm El Sheikh 2n | 13 | Temples and tombs, Museums, Hiking and adventure, Diving and snorkelling, Beach and rest | Anyone |
| Q30 | Cairo, Upper Egypt and the quieter Red Sea | Cairo & Giza 2n → Luxor 3n → Aswan 2n → Marsa Alam 5n | 13 | Temples and tombs, Food and markets, Everyday life and villages, Diving and snorkelling, Beach and rest | Anyone |
| Q31 | Abydos, Dendera and a Nile cruise | Cairo & Giza 2n → Luxor 3n → Abydos & Dendera (day trip) → *Nile cruise 4n* → Aswan 2n | 12 | Temples and tombs, Sailing on the Nile, Museums, Everyday life and villages, Slow days | Returning |
| Q32 | Cairo and Sinai | Cairo & Giza 3n → Dahab 4n → St Catherine 1n → Sharm El Sheikh 2n | 11 | Museums, Food and markets, Hiking and adventure, Diving and snorkelling, Beach and rest, Slow days | Returning |
| Q33 | Siwa and the north, slowly | Alexandria 2n → Siwa 4n → El Alamein 1n → Cairo & Giza 4n | 12 | Desert and stars, Everyday life and villages, Museums, Food and markets, Slow days | Returning |
| Q34 | Cairo and a week by the sea | Cairo & Giza 3n → Hurghada 7n | 11 | Museums, Food and markets, Beach and rest, Diving and snorkelling, Slow days | Anyone |
| Q35 | The White Desert, Cairo and Dahab | Fayoum 1n → Bahariya & White Desert 1n → Cairo & Giza 3n → Dahab 3n → Sharm El Sheikh 2n | 11 | Desert and stars, Museums, Food and markets, Hiking and adventure, Diving and snorkelling, Beach and rest | Anyone |

## 15+ days

| # | Name | Route | Days | Matches | Better for |
|---|---|---|---|---|---|
| Q36 | Alexandria to the Red Sea | Alexandria 2n → Cairo & Giza 3n → Aswan 2n → Abu Simbel (day trip) → *Nile cruise 3n* → Luxor 2n → Hurghada 4n | 17 | Temples and tombs, Sailing on the Nile, Museums, Food and markets, Everyday life and villages, Beach and rest, Diving and snorkelling | Anyone |
| Q37 | The Nile and the sea, slowly | Cairo & Giza 4n → Aswan 2n → *Nile cruise 3n* → Luxor 3n → Hurghada 5n | 18 | Temples and tombs, Sailing on the Nile, Museums, Food and markets, Beach and rest, Diving and snorkelling, Slow days | Anyone |
| Q38 | The desert, the Nile and the sea | Fayoum 1n → Bahariya & White Desert 1n → Cairo & Giza 3n → Aswan 2n → Abu Simbel (day trip) → *Nile cruise 3n* → Luxor 2n → Hurghada 4n | 17 | Desert and stars, Temples and tombs, Sailing on the Nile, Museums, Hiking and adventure, Beach and rest, Diving and snorkelling | Anyone |
| Q39 | Siwa and the Nile | Alexandria 2n → Siwa 3n → El Alamein 1n → Cairo & Giza 3n → Aswan 2n → Abu Simbel (day trip) → *Nile cruise 3n* → Luxor 2n | 17 | Desert and stars, Temples and tombs, Sailing on the Nile, Museums, Food and markets, Everyday life and villages, Slow days | Returning |
| Q40 | The Nile and Sinai | Cairo & Giza 3n → Aswan 2n → Abu Simbel (day trip) → *Nile cruise 3n* → Luxor 2n → Dahab 3n → St Catherine 1n → Sharm El Sheikh 2n | 17 | Temples and tombs, Sailing on the Nile, Museums, Hiking and adventure, Diving and snorkelling, Beach and rest | Anyone |
| Q41 | Upper Egypt and the quieter Red Sea | Cairo & Giza 3n → Luxor 3n → Aswan 3n → Marsa Alam 6n | 16 | Temples and tombs, Museums, Food and markets, Everyday life and villages, Diving and snorkelling, Beach and rest, Slow days | Anyone |
| Q42 | Siwa, Cairo and Dahab | Alexandria 2n → Siwa 4n → El Alamein 1n → Cairo & Giza 3n → Dahab 3n → Sharm El Sheikh 2n | 16 | Desert and stars, Museums, Food and markets, Everyday life and villages, Diving and snorkelling, Beach and rest, Slow days | Returning |
