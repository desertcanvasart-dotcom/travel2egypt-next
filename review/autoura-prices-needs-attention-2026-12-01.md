# Autoura prices: needs attention (updated 1 Dec 2026, afternoon)

Priced on the website: 36 tours (CAI-09 added 1 Dec). Needs attention: 2.

## Done
- **T2E-DT-ASW-02 Aswan by Private Car & Guide:** owner chose the Town Tour car card. Repriced and applied on 30 Nov.
- **T2E-DT-CAI-09 Giza Pyramids, the Citadel Mosques & Khan el-Khalili:** mapped to `/giza-pyramids-sultan-hassan-and-khan-el-khalili`.
  - Same sites: the plateau, one pyramid interior (Khafre), Sultan Hassan, Khan el-Khalili.
  - Applied 1 Dec. EN 142/88/73/63/57/53/50/48 (1–8 travellers). From €48 (ES €51, JA €55).
  - Rollback: `migration/rollback/wp-page-87829.before-group-prices.2026-12-01T14-02-51-804Z.json`.

- **T2E-DT-LXR-04 Full Day on Luxor's West Bank:** owner ruled on 1 Dec that the tombs of Tutankhamun and Nefertari are extras. LXR-04 puts both tickets in the price, so it stays unmapped. Owner deactivated LXR-04 in Autoura on 1 Dec (16:12 UTC); nothing else in Autoura used it. The Grand West Bank page (`/private-tour-full-day-to-grand-west-bank`) stays priced from LXR-10, which has neither tomb.
  - Checked live in EN/ES/JA: both tombs are under Not included and shown as optional stops; Nefertari's is marked closed at present. No site change needed.

## Waiting on Autoura (owner)
- **T2E-PKG-07-SLP Egypt in 7 Days: Cairo, the Sleeper Train & a Three-Night Nile Cruise:** mapped to `/epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs`. Same 7 days: Cairo, sleeper train, Aswan cruise, Kom Ombo, Edfu, Luxor both banks, flight to Cairo. Not priced yet, for two reasons:
  1. No Luxor car card covers both banks in one day (Valley of the Kings, Hatshepsut, Colossi, Karnak, Luxor Temple) for a sedan (1–2 travellers) or a Hiace (3–8). Add one in Rates → Transportation.
  2. The engine's figure includes the EgyptAir Luxor → Cairo flight (€168.47 per person cost). Remove the flight from the template, since flights are never in a website price.

  Once both are fixed, re-run compute + sync and the page gets its group prices.

## No website page: decide in Autoura (owner)
- **T2E-DT-LXR-01 The Ultimate Luxor Day Tour: Six Monuments:** an older copy of LXR-11, which is the live Ultimate Luxor page (LXR-01 adds the Valley of the Queens). Suggest: deactivate.
