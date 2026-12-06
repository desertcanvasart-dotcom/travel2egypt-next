/**
 * 5-day Lake Nasser cruise: the ES/JA guide-language prices were 220 / 240 against EUR 1,390 in English.
 * Rule of 9 Nov 2026 (guide-language-prices-2026-11-09.mjs), 3 guided days: +34 ES, +54 JA. Owner OK 6 Dec 2026.
 *   node --env-file=<.env> scripts/lake-nasser-cruise-es-ja-price-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from './lib/content-gates.mjs';

const ID = 'wp-page-90425';
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const d = await c.getDocument(ID);
if (await c.getDocument(`drafts.${ID}`)) throw new Error('a draft exists: handle it first');
const g = d.guideLanguagePrices;
if (d.priceFrom !== 1390 || g?.es !== 220 || g?.ja !== 240) throw new Error(`unexpected prices ${d.priceFrom} ${JSON.stringify(g)}`);
console.log(`${ID}: es 220 → 1424, ja 240 → 1444 (en 1390 unchanged)`);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [ID], 'before-es-ja-price');
await c.patch(ID).ifRevisionId(d._rev).set({ 'guideLanguagePrices.es': 1424, 'guideLanguagePrices.ja': 1444 }).commit();
console.log('APPLIED', JSON.stringify((await c.getDocument(ID)).guideLanguagePrices));
