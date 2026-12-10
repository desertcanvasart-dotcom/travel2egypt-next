/**
 * Publish the 9-day dahabiya draft (owner, 10 Dec 2026: "Yes, publish it"): the draft written by
 * dahabiya-9day-prices-draft-2026-12-10.mjs becomes the live page, and seo.noIndex is lifted.
 *   node --env-file=.env scripts/itinerary-format/dahabiya-9day-publish-2026-12-10.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';
import { KEEP } from './dahabiya-9day-retire-2026-12-10.paths.mjs';

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const d = await c.getDocument(`drafts.${KEEP}`), p = await c.getDocument(KEEP);
if (!d || !p) throw new Error('draft or published page missing');
if (!(d.priceTiers ?? []).length || d.priceFrom !== 3269) throw new Error('draft is not the priced draft');
const { _rev, _updatedAt, _createdAt, ...rest } = d;
const doc = { ...rest, _id: KEEP, seo: { ...rest.seo, noIndex: false } };
console.log(`publish ${KEEP}: tiers ${doc.priceTiers.length}, from €${doc.priceFrom}, noIndex ${p.seo?.noIndex} → false`);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [KEEP], 'before-dahabiya-9day-publish');
await c.transaction().createOrReplace(doc).delete(`drafts.${KEEP}`).commit();
console.log('PUBLISHED');
