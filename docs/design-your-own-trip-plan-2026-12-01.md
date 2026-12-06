# Design your own trip — build plan (draft, 1 Dec 2026)

**Status:** owner decisions made 6 Dec 2026 (§3). The hidden EN page (1b) is built. No form, no links, until after the 14 Dec reading. The form (1c) is built on `feat/trip-planner-form`: don't merge it before the reading and the owner's OK.
**Idea taken from:** the Khayal Studio demo (travel2egypt-demo.khayal-studio.workers.dev), reviewed 1 Dec 2026.
**Goal:** give people who don't want a ready-made package a way to draw their own Egypt trip, see what it involves, and send it to us as an enquiry we can price.

---

## 1. What we take from the demo, and what we don't

| Take | Leave |
|---|---|
| A map of Egypt where you tap places and the route draws itself | Their invented prices ("felucca from $25", "$1,350–2,070") |
| Automatic legs between stops (flight / drive / Nile cruise) and suggested days | A separate site with no ES/JA, no SEO, no Sanity |
| "Closest ready-made tour" match | Browser-only storage (enquiries never reach anyone) |
| Route stored in the link, so it can be shared and WhatsApp'd | A quiz whose results nobody has checked (theirs ends an 8-day trip in Siwa with no way back) |
| A 7-tap quiz that drafts a starting route | Dashboard pages fed by invented numbers (trend radar, audiences, creators) |
| A pipeline board for enquiries | |

## 2. Timing: the buying-path freeze

The measurement window runs until **13 Dec**, with the reading on **14 Dec**. A planner that sends enquiries is a change to the buying path, so:

- **Until 13 Dec:** owner decisions, data entry, and building on a **hidden, noindex URL** that nothing on the site links to. No nav, homepage or tour-page links. No new lead source live in production.
- **From 14 Dec (after the reading):** switch it on and link to it.

## 3. Owner decisions (6 Dec 2026)

1. **Places:** the 15 proposed. El Alamein is a place to sleep.
2. **Price:** "Similar trips from €X" from the closest package; no price when none is close. Flights are never included.
3. **Travel times, nights, months:** `review/design-your-trip/places-and-travel-tables.md`. Direct flights to count on: Cairo–Abu Simbel and Luxor–Sharm. Hurghada–Sharm goes through Cairo.
4. **Beside a cruise:** 1 hotel night in Luxor and 1 in Aswan.
5. **Reply promise:** by 8 PM Cairo, same day. For late requests the site already says "or by 10 AM the next morning"; confirm the same here.
6. **Name and address:** "Design your own Egypt", `/design-your-trip`.

**Changed while building:** the places live in `src/lib/planner/places.ts`, not in new Sanity fields, so no schema change was needed (this replaces phase 1a and the `city` fields in §4).

## 4. Data (Sanity + a small rules file)

- **Planner fields on the existing `city` document** (no new document type): map position (lat/lon), type (History / Culture / Desert / Sea), suggested days, best months, airport yes/no, one-line tagline. Localized like the rest of `city`.
- **"Things to do" = our real day tours in that city** (already linked to cities, with Autoura prices or no price). No invented activity prices.
- **Legs:** a typed file in the repo, `src/lib/planner/legs.ts`, owner-reviewed: `{ from, to, mode: 'flight'|'drive'|'nile'|'ferry', hours, note }`. It can move into Sanity later if you want to edit it yourself.
- **Route rules** in code (tested):
  - a trip must start and end at a place with an airport, or the planner adds the return leg and its days;
  - Abu Simbel only after Aswan;
  - Siwa / White Desert warn about the drive times.

## 5. The page (Phase 1, EN)

- **Map:** our own SVG of Egypt (no map library, no map tiles). Keeps the page fast; the mobile performance work stays intact.
- **Place panel:** tagline, best months, suggested days, 3–5 of our day tours there, "Add to my route". Pre-filled from Sanity.
- **Route panel:**
  - stops in order, which you can reorder or remove;
  - legs drawn automatically;
  - total days, adjustable with + and −;
  - closest ready-made package;
  - the price line from decision 2.
- **Route in the URL** (`?route=cairo,luxor,aswan&days=9`) so it can be shared and bookmarked.
- **Send:** the existing lead form fields (month or date, travellers, budget band, email, WhatsApp, notes). It posts to the **existing `/api/lead`**.
- **WhatsApp it:** prefilled message with the route (we already do per-page prefill).
- **Phone first:** map on top, route as a bottom sheet.

## 6. Enquiry plumbing (reuse what's live)

- `/api/lead`: new source `planner`, new enquiry type `custom_route`, and a `route` field (list of place slugs + days per stop) checked against the known places.
- **Migration 0014** (`leads.route jsonb`), applied manually by you as always. Fail-soft: until it runs, the route still goes in the email and the Autoura notes.
- The team email and the Autoura CRM payload show the route as readable text: "Cairo 3d → Luxor 3d (Nile cruise 3–4 nights) → Aswan 2d · 9 days".
- Test mode works as now (`@test.travel2egypt.org`).

## 7. Measuring it

- `/admin/report` gets a **planner funnel**: planner page views (existing cookieless counter) → enquiries with source `planner` → status quoted / booked.
- Optional small cookieless counters for "route built" and "send opened". These are totals only, nothing per visitor.

## 8. Phases and PRs

| Phase | What | When |
|---|---|---|
| 0 | Owner decisions (§3); I draft legs, days and months for review | now |
| 1a | Sanity planner fields + data entry for the 15 places | before 13 Dec (no visible change) |
| 1b | Planner page on hidden noindex URL, EN, with route rules + tests | before 13 Dec |
| 1c | Lead plumbing: source, enquiry type, route field, migration 0014; switched on | after 14 Dec reading |
| 2 | Launch: link from nav "Plan", homepage, package hubs; GSC indexing request | after 14 Dec, your OK |
| 3 | Quiz "Find my Egypt": 7 taps → starting route in the planner (rules table; every possible output route listed for your review before launch) | after Phase 2 |
| 4 | ES + JA versions (localized URLs, copy through the content canon) | after EN proves itself |
| 5 | Concierge hand-off: "Refine with our concierge" opens the chat with the route already loaded (uses the existing brief flow) | later |
| 6 | Admin pipeline board: drag-and-drop over `leads.status` (new → quoted → deposit → confirmed → travelling → completed), filters by market, source and region | can run in parallel; not buying path |

Dashboard pieces we **don't** copy yet: trend radar, audiences, ad builder, creators. They need real ad and social data we don't have. Worth revisiting once ads and social accounts are running.

## 9. Risks

- **Bad routes reach customers.** Mitigated by the route rules, by your review of every quiz output, and by the team pricing every enquiry by hand anyway.
- **Wrong prices.** Mitigated by showing only real Autoura prices, or no price.
- **Page weight.** SVG map, no libraries; check mobile Lighthouse before launch.
- **Freeze.** Nothing visible or sending until after the 14 Dec reading.
