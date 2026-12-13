/**
 * Owner, 13 Dec 2026 ("Yes, price the 3"): the three Red Sea excursions that Autoura can price under the
 * two-entries rule (26 Nov): group = fixed per person, private = all-inclusive per person by group size.
 * Autoura cost × 1.3, rounded up to whole euros (site rule); EGP→EUR 0.01706, USD→EUR 0.926269 (Autoura, 13 Dec).
 * No guide, so one price in every language.
 *   node --env-file=.env scripts/itinerary-format/red-sea-three-prices-2026-12-13.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const EGP = 0.01706, USD = 0.926269, M = 1.3;
const up = (x) => Math.ceil(Math.round(x * 100) / 100);
const PAGES = {
  'tour.giftun-island-shared-snorkeling-day-from-hurghada': { kind: 'group', pp: up(1900 * EGP * M), src: 'Autoura ACT-4US24P Giftun Island Snorkeling (group) EGP 1,900 pp' },
  'tour.dolphins-dance-group-shared-seas-full-day-snorkeling-tour': { kind: 'group', pp: up(40 * USD * M), src: "Autoura ACT-LBDA26 Dolphins' Dance USD 40 pp" },
  'wp-page-88558': { kind: 'private', bands: { 1: up(2600 * EGP * M), 2: up(2600 * EGP * M), ...Object.fromEntries([3, 4, 5, 6, 7, 8].map((n) => [n, up(2900 * EGP * M)])) }, src: 'Autoura ACT-0TWO4R Giftun Island Snorkeling private, EGP 2,600 pp 1–2 / 2,900 pp 3–8' },
};
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const sets = {};
for (const [id, p] of Object.entries(PAGES)) {
  const d = await c.getDocument(id);
  if (!d || d.hidden) throw new Error(`${id} missing or hidden`);
  if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists`);
  if (d.tourMode !== p.kind) throw new Error(`${id}: tourMode ${d.tourMode}, expected ${p.kind}`);
  const set = { groupPricesSource: `${p.src} · priced 2026-12-13` };
  if (p.kind === 'group') set.priceFrom = p.pp;
  else {
    set.priceFrom = Math.min(...Object.values(p.bands));
    set.groupPrices = ['en', 'es', 'ja'].map((lang) => ({ _key: lang, _type: 'groupPriceLang', lang, bands: Object.entries(p.bands).map(([n, v]) => ({ _key: `p${n}`, _type: 'groupPriceBand', minPax: +n, maxPax: +n, perPerson: v })) }));
  }
  sets[id] = set;
  console.log(id, d.priceFrom ?? '—', '→', set.priceFrom, p.bands ? JSON.stringify(p.bands) : '(fixed per person)', d.guideLanguagePrices ? 'has guideLanguagePrices (will unset)' : '');
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, Object.keys(sets), 'before-red-sea-three-prices');
const tx = c.transaction();
for (const [id, set] of Object.entries(sets)) tx.patch(id, (q) => q.set(set).unset(['guideLanguagePrices']));
await tx.commit();
console.log('APPLIED');
