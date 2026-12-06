/**
 * Lake Nasser by Small Boat, two standard programmes (owner, 6 Dec 2026: "Use the new URLs, publish NOW").
 *  1. The 29 Nov small-boat page (tour.lake-nasser-boat-safari-abu-simbel-to-aswan) becomes the 3-night page:
 *     same _id, new slugs in EN/ES/JA (the old URLs 301 to the new ones, see the redirect map).
 *  2. A new page tour.lake-nasser-by-small-boat-4-nights is created as a shell (theme, cities, hero copied from
 *     the 3-night page; no price). The copy for both is written by import-lake-nasser-small-boat-2026-12-06.mjs.
 *   node --env-file=<.env> scripts/itinerary-format/create-lake-nasser-small-boat-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const apply = process.argv.includes('--apply');
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const ID3 = 'tour.lake-nasser-boat-safari-abu-simbel-to-aswan';
const ID4 = 'tour.lake-nasser-by-small-boat-4-nights';
export const SLUGS = {
  3: { en: 'lake-nasser-by-small-boat-3-nights', es: 'lago-nasser-en-barco-pequeno-3-noches', ja: 'kogata-boto-de-meguru-naseru-ko-3-paku' },
  4: { en: 'lake-nasser-by-small-boat-4-nights', es: 'lago-nasser-en-barco-pequeno-4-noches', ja: 'kogata-boto-de-meguru-naseru-ko-4-haku' },
};
const slugArr = (m) => Object.entries(m).map(([l, s]) => ({ _key: l, _type: 'object', value: { _type: 'slug', current: s } }));

const src = await c.getDocument(ID3);
if (!src) throw new Error(`${ID3} missing`);
if (await c.getDocument(`drafts.${ID3}`)) throw new Error(`drafts.${ID3} exists: handle it first`);
for (const n of [3, 4]) for (const [l, s] of Object.entries(SLUGS[n])) {
  const taken = (await c.fetch('*[_type == "tour" && slug[_key == $l][0].value.current == $s]._id', { l, s })).filter((id) => id !== ID3 && id !== ID4);
  if (taken.length) throw new Error(`${l} slug ${s} taken by ${taken.join(', ')}`);
}
console.log('3 nights:', ID3, src.slug.map((s) => `${s._key}:${s.value.current}`).join(' '), '→', Object.values(SLUGS[3]).join(' '));
const exists4 = await c.getDocument(ID4);
console.log('4 nights:', ID4, exists4 ? 'EXISTS (slugs re-set only)' : 'new shell', Object.values(SLUGS[4]).join(' '));
if (!apply) { console.log('dry run'); process.exit(0); }

await writeRollback(c, [ID3], 'before-small-boat-3-nights');
await c.patch(ID3).set({ slug: slugArr(SLUGS[3]) }).commit();
if (!exists4) {
  await c.create({
    _id: ID4, _type: 'tour', type: 'package', tourMode: src.tourMode ?? 'private', durationDays: 5,
    theme: src.theme, cities: src.cities, heroImage: src.heroImage,
    title: src.title, slug: slugArr(SLUGS[4]),
    relatedTours: [{ _key: 'rel-3-nights', _type: 'reference', _ref: ID3 }],
    migration: { createdBy: 'create-lake-nasser-small-boat-2026-12-06', createdAt: new Date().toISOString() },
  });
} else await c.patch(ID4).set({ slug: slugArr(SLUGS[4]) }).commit();
console.log('APPLIED');
