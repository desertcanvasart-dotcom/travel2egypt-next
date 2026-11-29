/**
 * Owner, 29 Nov 2026: "Yes, do that" — the Mount Sinai sunrise trek had an old draft (23 Jul) whose only difference
 * from the published page was a hero image the page lacks. Copy that hero onto the published page, then discard the
 * draft, so the Red Sea day-tour import can run on it. Rollback of both written first.
 *   node --env-file=<.env> scripts/day-tour-format/sinai-sunrise-hero-from-draft-2026-11-29.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';
const ID = 'tour.mount-sinai-sunrise-trek-group-day-tour';
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const pub = await c.getDocument(ID), dr = await c.getDocument(`drafts.${ID}`);
if (!dr) { console.log('no draft: nothing to do'); process.exit(0); }
const diff = [...new Set([...Object.keys(pub), ...Object.keys(dr)])].filter((k) => !k.startsWith('_') && JSON.stringify(pub[k]) !== JSON.stringify(dr[k]));
console.log('fields that differ:', diff.join(', '), '| draft hero:', dr.heroImage?.asset?._ref);
if (pub.heroImage) throw new Error('published already has a hero');
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [ID, `drafts.${ID}`], 'before-sinai-sunrise-hero');
await c.transaction().patch(ID, (p) => p.set({ heroImage: dr.heroImage })).delete(`drafts.${ID}`).commit();
console.log('APPLIED: hero copied, draft discarded');
