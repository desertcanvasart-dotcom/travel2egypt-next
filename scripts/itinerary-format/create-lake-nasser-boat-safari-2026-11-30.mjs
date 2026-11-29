/**
 * Create the new Lake Nasser small-boat safari (owner, 29–30 Nov 2026: "Build the new Lake Nasser boat safari from
 * the birdwatching one"; "Use your defaults"). 4 days, Abu Simbel → Aswan, the whole boat for your party, an
 * Egyptologist and a naturalist, swimming only where the crew says it is safe. This step creates the page shell
 * (new _id, slugs, type; theme and cities from the birdwatching safari, hero from the 4-day fishing trip; no price); the copy is written
 * by import-old-packages-2026-11-28.mjs (config line 'lake-nasser-boat-safari-abu-simbel-to-aswan').
 *   node --env-file=<.env> scripts/itinerary-format/create-lake-nasser-boat-safari-2026-11-30.mjs --es <slug> --ja <slug> [--apply]
 */
import { createClient } from '@sanity/client';
const args = process.argv.slice(2);
const arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const ID = 'tour.lake-nasser-boat-safari-abu-simbel-to-aswan';
const SLUGS = { en: 'lake-nasser-boat-safari-abu-simbel-to-aswan', es: arg('--es'), ja: arg('--ja') };
if (!SLUGS.es || !SLUGS.ja) throw new Error('pass --es and --ja slugs');
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const src = await c.getDocument('tour.lake-nasser-birdwatching-boat-safari');
// The birdwatching safari has no hero; the 4-day fishing trip's (a small boat on the lake) is reused.
const heroSrc = await c.getDocument('wp-page-130067');
if (!heroSrc?.heroImage) throw new Error('no hero to reuse');
if (await c.getDocument(ID)) throw new Error(`${ID} exists already`);
for (const [l, s] of Object.entries(SLUGS)) {
  const taken = await c.fetch('*[_type == "tour" && slug[_key == $l][0].value.current == $s]._id', { l, s });
  if (taken.length) throw new Error(`${l} slug ${s} taken by ${taken.join(', ')}`);
}
const TITLE = { en: 'Lake Nasser by Small Boat: 4 Days from Abu Simbel to Aswan', es: 'Lago Nasser en barco pequeño: 4 días de Abu Simbel a Asuán', ja: '小型ボートで巡るナセル湖：アブ・シンベルからアスワンへの4日間' };
const doc = {
  _id: ID, _type: 'tour', type: 'package', tourMode: 'private', durationDays: 4,
  theme: src.theme, cities: src.cities, heroImage: heroSrc.heroImage,
  title: Object.entries(TITLE).map(([l, v]) => ({ _key: l, _type: 'internationalizedArrayStringValue', value: v })),
  slug: Object.entries(SLUGS).map(([l, s]) => ({ _key: l, _type: 'object', value: { _type: 'slug', current: s } })),
  relatedTours: [{ _key: 'rel-birdwatching', _type: 'reference', _ref: src._id }],
  migration: { createdBy: 'create-lake-nasser-boat-safari-2026-11-30', createdAt: new Date().toISOString() },
};
console.log(JSON.stringify({ ...doc, heroImage: '(birdwatching hero)' }, null, 1).slice(0, 1200));
if (!args.includes('--apply')) { console.log('dry run'); process.exit(0); }
await c.create(doc);
console.log('CREATED', ID);
