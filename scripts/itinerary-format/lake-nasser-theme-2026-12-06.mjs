/**
 * A separate "Lake Nasser" package theme (owner, 6 Dec 2026: "Yes, set up a separate Lake Nasser theme") for the
 * two small-boat pages and the two Lake Nasser cruises. No hub page (tourLanding) yet: a theme without one shows
 * as plain text in the breadcrumb. /nile-cruise-holidays lists tours by theme, so its list is pinned
 * (relatedTours) to its live Nile tours in today's order, which keeps the two Lake Nasser cruises on it.
 *   node --env-file=<.env> scripts/itinerary-format/lake-nasser-theme-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const THEME = 'theme-lake-nasser';
const NILE = 'theme-nile-cruise';
const HUB = 'tourLanding.nile-cruise-holidays';
const BOATS = ['tour.lake-nasser-boat-safari-abu-simbel-to-aswan', 'tour.lake-nasser-by-small-boat-4-nights'];
const CRUISES = ['wp-page-90425', 'wp-page-90443'];
const IDS = [...BOATS, ...CRUISES];
const NAME = { en: 'Lake Nasser', es: 'Lago Nasser', ja: 'ナセル湖' };
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });

if (await c.getDocument(THEME)) throw new Error(`${THEME} exists already`);
for (const id of [...IDS, HUB]) if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists: handle it first`);
for (const id of IDS) { const d = await c.getDocument(id); if (d?.theme?._ref !== NILE) throw new Error(`${id}: theme ${d?.theme?._ref}`); }
const hub = await c.getDocument(HUB);
if (hub.relatedTours?.length) throw new Error(`${HUB} is already curated`);
// Same filter and order as the hub's automatic list, minus retired (hidden) tours and the small boats.
const list = (await c.fetch('*[_type == "tour" && !(_id in path("drafts.**")) && type == "package" && tourMode == "private" && hidden != true && theme._ref == $t] | order(durationDays asc, _createdAt desc){_id, "t": title[_key == "en"][0].value}', { t: NILE })).filter((x) => !BOATS.includes(x._id));
for (const id of CRUISES) if (!list.some((x) => x._id === id)) throw new Error(`${id} not on the hub list`);
console.log(`create ${THEME}: ${Object.values(NAME).join(' / ')}\nmove ${IDS.join(', ')}\npin ${HUB}:`);
for (const x of list) console.log(`  ${x._id} ${x.t}`);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }

await writeRollback(c, [...IDS, HUB], 'before-lake-nasser-theme');
const tx = c.transaction();
tx.create({
  _id: THEME, _type: 'theme', orderRank: 155,
  name: Object.entries(NAME).map(([l, value]) => ({ _key: l, _type: 'internationalizedArrayStringValue', value })),
  slug: [{ _key: 'en', value: { _type: 'slug', current: 'lake-nasser' } }],
});
for (const id of IDS) tx.patch(id, (p) => p.set({ theme: { _type: 'reference', _ref: THEME } }));
tx.patch(HUB, (p) => p.set({ relatedTours: list.map((x) => ({ _key: `pin-${x._id}`, _type: 'reference', _ref: x._id })) }));
await tx.commit();
console.log('APPLIED', await c.fetch('*[_type == "tour" && theme._ref == $t]{_id, "theme": theme->name[].value}', { t: THEME }), 'hub list', (await c.getDocument(HUB)).relatedTours.length);
