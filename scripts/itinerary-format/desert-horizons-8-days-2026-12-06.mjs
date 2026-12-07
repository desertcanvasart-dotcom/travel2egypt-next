/**
 * Desert Horizons 8 days was imported with durationDays 9 (typo, 23 Nov). The locked copy says 8 days, 7 nights, and the
 * approved layout only shows when the number matches the itinerary. Owner OK 6 Dec 2026.
 *   node --env-file=<.env> scripts/itinerary-format/desert-horizons-8-days-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const ID = 'tour.desert-horizons-8-day-bahariya-siwa';
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const d = await c.getDocument(ID);
if (await c.getDocument(`drafts.${ID}`)) throw new Error('a draft exists: handle it first');
if (d.durationDays !== 9) throw new Error(`durationDays is ${d.durationDays}`);
for (const l of ['en', 'es', 'ja']) if (d.itineraryDays.filter((x) => x.lang === l).length !== 8) throw new Error(`${l}: not 8 days`);
console.log(`${ID}: durationDays 9 → 8`);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [ID], 'before-8-days');
await c.patch(ID).ifRevisionId(d._rev).set({ durationDays: 8 }).commit();
console.log('APPLIED');
