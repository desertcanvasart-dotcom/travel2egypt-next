/**
 * Lake Nasser by Small Boat, 3 and 4 Nights: theme Adventure → Nile Cruise, where the two Lake Nasser cruises
 * already sit (owner, 6 Dec 2026: "Yes, move them").
 *   node --env-file=<.env> scripts/itinerary-format/theme-lake-nasser-small-boat-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const IDS = ['tour.lake-nasser-boat-safari-abu-simbel-to-aswan', 'tour.lake-nasser-by-small-boat-4-nights'];
const [FROM, TO] = ['theme-adventure', 'theme-nile-cruise'];
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
for (const id of IDS) {
  const d = await c.getDocument(id);
  if (d?.theme?._ref !== FROM) throw new Error(`${id}: theme is ${d?.theme?._ref}, expected ${FROM}`);
  if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists: handle it first`);
  console.log(`${id}: ${FROM} → ${TO}`);
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, IDS, 'before-nile-theme');
const tx = c.transaction();
for (const id of IDS) tx.patch(id, (p) => p.set({ theme: { _type: 'reference', _ref: TO } }));
await tx.commit();
for (const id of IDS) console.log('NOW', id, (await c.getDocument(id)).theme._ref);
