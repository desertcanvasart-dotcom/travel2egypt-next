/**
 * Hurghada to Luxor: Private Transfer by Car — priced PER CAR (owner, 6 Dec 2026: "€152 with tip+water").
 * Same method as Luxor to Hurghada (#357): Autoura card (sedan HURGHADA-LUXOR EGP 6,500) + driver tip EGP 250
 * + water EGP 20 x 2, x 1.3 house margin, at ~58.27 EGP/EUR, rounded up = EUR 152. Van (3-8) EGP 7,250 ~ EUR 171.
 * priceBasis 'perCar', priceFrom 152, no per-person bands, no guide-language prices.
 *   node --env-file=<.env> scripts/day-tour-format/hurghada-luxor-per-car-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeFileSync } from 'node:fs';
const ID = 'wp-page-88561';
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN, useCdn: false });
const doc = await c.getDocument(ID);
const draft = await c.getDocument(`drafts.${ID}`);
if (!doc) throw new Error('missing ' + ID);
if (draft) throw new Error('a draft exists: publish or discard it first');
const UNSET = ['groupPrices', 'guideLanguagePrices', 'groupPricesSource'].filter((f) => doc[f] !== undefined);
console.log(`${ID}: priceBasis ${doc.priceBasis ?? '—'} → perCar · priceFrom ${doc.priceFrom} → 152 · unset ${UNSET.join(', ') || 'nothing'}`);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
const f = new URL(`../../migration/rollback/${ID}.before-per-car.${new Date().toISOString().replace(/[:.]/g, '-')}.json`, import.meta.url);
writeFileSync(f, JSON.stringify(doc, null, 1)); console.log('rollback', f.pathname);
let p = c.patch(ID).set({ priceBasis: 'perCar', priceFrom: 152 });
if (UNSET.length) p = p.unset(UNSET);
await p.commit(); console.log('APPLIED');
