/**
 * 8-day Aswan package (wp-page-89649): price on request (owner, 6 Dec 2026).
 * The From price (EUR 735; ES 802, JA 842) was below cost, so it is removed in all three languages.
 *   node --env-file=.env scripts/aswan-package-price-on-request-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from './lib/content-gates.mjs';

const apply = process.argv.includes('--apply');
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const ID = 'wp-page-89649';
const show = (d) => JSON.stringify({ priceFrom: d.priceFrom ?? null, guideLanguagePrices: d.guideLanguagePrices ?? null });

const doc = await c.getDocument(ID);
if (!doc) throw new Error(`${ID} missing`);
if (await c.getDocument(`drafts.${ID}`)) throw new Error(`drafts.${ID} exists: handle it first`);
console.log('now:', show(doc));
if (doc.priceFrom == null && doc.guideLanguagePrices == null) { console.log('already on request'); process.exit(0); }
if (doc.priceFrom !== 735) throw new Error(`unexpected priceFrom ${doc.priceFrom}`);
if (!apply) { console.log('dry run: would unset priceFrom and guideLanguagePrices'); process.exit(0); }

await writeRollback(c, [ID], 'before-price-on-request');
await c.patch(ID).ifRevisionId(doc._rev).unset(['priceFrom', 'guideLanguagePrices']).commit();
console.log('APPLIED:', show(await c.getDocument(ID)));
