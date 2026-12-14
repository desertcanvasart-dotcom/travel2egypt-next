# Pain-point hub: founder decisions, 14 December 2026

Recorded from the founder's answers to the Phase 0 report (`docs/pain-point-hub-phase0-2026-12-14.md`). These decisions override the structure plan and the Phase 0 report wherever they disagree.

## Decided

| # | Topic | Decision |
|---|---|---|
| 1 | What every day tour includes (a rule) | Car with driver, **driver tip included**, a **language-matched Egyptologist guide**, entrance fees, **lunch** and **water**. The owner-locked standard FAQ (`src/lib/standardFaq.ts`) currently says "meals only where stated". It must be brought into line with this rule (new locked wording, all three languages). |
| 2 | Reply-time promise | The promise already on the website is correct and stays: **a reply by 8 PM Cairo time the same day, or by 10 AM the next morning**. The `response_time` entry in the commitments manifest uses this wording and is `confirmed`. Ignore any other reply-time figure, including the "within 3 minutes" WhatsApp welcome. |
| 3 | New category name | **What goes wrong** is approved. |
| 4 | Corrections to the five articles | The correction directions in the plan (section 3.4) are approved in EN, ES and JA. The exact sentences still go into a locked copy file before any script runs (canon Gate A). |
| 5 | Tipping figures | EN and ES are aligned to the Japanese article. A monument guard who shows a special spot or takes a photo for you: **10–20 EGP**. This replaces 25–50 and 50–100 EGP. The advice to pay a guard to open a closed area is removed in EN and ES, as the plan says. |
| 6 | Japanese articles | Keep the Japanese versions as they are. They are written for Japanese readers and are not translations of the English. Do not rewrite them to match EN. |
| 7 | Touts hero image | Keep it. |
| 8 | Commitments on pages | Build a new content block (`commitments`) that shows entries from the manifest by key. |
| 9 | Product-page FAQ | Use the existing standard FAQ on every tour page (`src/lib/standardFaq.ts`), not new Sanity entries for each product family. |

## Malaria line: approved by the founder, 14 Dec 2026

**Malaria line (health-and-safety article).** Replaces the current "effectively eliminated from most of the country … Fayoum" sentence:

> Egypt has been certified malaria-free by the World Health Organization since 20 October 2024. Mosquitoes still bite, especially near the Nile in summer, so bring insect repellent. Source: World Health Organization. Checked December 2026.

Source: https://www.who.int/news/item/20-10-2024-egypt-is-certified-malaria-free-by-who

## Pending drafts (decided 14 Dec 2026)

- `drafts.wp-page-60931` (solo woman, stale WordPress import): **delete**. Done by the Phase 1 script, with a rollback copy saved first. The live article is unchanged.
- `drafts.wp-page-60908` (health and safety, unfinished hospitals section): **keep**. The malaria fix is applied to both the live article and this draft. The hospitals section is finished later, once its three facts are checked (consultation cost, recompression chambers, whether 112 works).

## Still open

- Plan section 2, items 1–4:
  1. Whether subcontracted guides follow the shopping-stop rule, and who checks.
  2. Commission on optional stops.
  3. Cruise refund terms and what counts as "same category".
  4. Escalation contact name, number, hours and response time.
- Price promise: not decided, not published.
