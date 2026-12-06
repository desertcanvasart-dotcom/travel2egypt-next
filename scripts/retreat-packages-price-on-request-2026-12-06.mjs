/**
 * 8-day Aswan and Luxor packages: price on request (owner, 6 Dec 2026).
 * Their From prices (Aswan EUR 735, ES 802, JA 842; Luxor EUR 700, ES 767, JA 807) were below cost at
 * five-star hotels, so they are removed in all three languages. Re-running skips a page already done.
 *   node --env-file=.env scripts/retreat-packages-price-on-request-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from './lib/content-gates.mjs';

const apply = process.argv.includes('--apply');
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const PAGES = { 'wp-page-89649': 735, 'wp-page-88972': 700 };
const show = (d) => JSON.stringify({ priceFrom: d.priceFrom ?? null, guideLanguagePrices: d.guideLanguagePrices ?? null });

for (const [id, expected] of Object.entries(PAGES)) {
  const doc = await c.getDocument(id);
  if (!doc) throw new Error(`${id} missing`);
  if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists: handle it first`);
  console.log(id, 'now:', show(doc));
  if (doc.priceFrom == null && doc.guideLanguagePrices == null) { console.log('  already on request'); continue; }
  if (doc.priceFrom !== expected) throw new Error(`${id}: unexpected priceFrom ${doc.priceFrom}`);
  if (!apply) { console.log('  dry run: would unset priceFrom and guideLanguagePrices'); continue; }
  await writeRollback(c, [id], 'before-price-on-request');
  await c.patch(id).ifRevisionId(doc._rev).unset(['priceFrom', 'guideLanguagePrices']).commit();
  console.log('  APPLIED:', show(await c.getDocument(id)));
}
