/**
 * 12 private packages: prices for 2, 4, 6 and 8 people, "From" = the 8-person price (owner, 6 Dec 2026).
 * Figures (package-group-prices-2026-12-06.json): what each page promises at the owner's Autoura rates + 30 %, summer hotel
 * rates, two to a room, no flights. 1, 3, 5 and 7 are left out: no single supplement yet, so the page says "ask us".
 *   node --env-file=.env scripts/package-group-prices-2026-12-06.mjs [--apply]
 */
import fs from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from './lib/content-gates.mjs';

const apply = process.argv.includes('--apply');
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', perspective: 'raw', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const prices = JSON.parse(fs.readFileSync(new URL('./package-group-prices-2026-12-06.json', import.meta.url), 'utf8'));
// The From prices the owner saw when approving: stop if one has changed since.
const EXPECTED = {
  "aswan-and-abu-simbel-from-luxor": 345,
  "2-day-tour-to-al-minya-from-cairo": 399,
  "10-day-egypt-cairo-alexandria-luxor-aswan": 2260,
  "10-days-nile-dreamer-tour-experience": 1985,
  "epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs": 1290,
  "4-days-cruise-from-aswan-to-luxor": 580,
  "cairo-and-nile-cruise-8-day-family-package": 1405,
  "cairo-and-nile-cruise-tour": 1565,
  "11-day-cairo-and-nile-cruise-round-trip": 2800,
  "4-day-history-culture-escape": 520,
  "cairo-and-alexandria-4-days-family-package": 665,
  "private-tour-2-day-trip-to-alexandria-from-cairo": 325
};

const plan = [];
for (const [slug, p] of Object.entries(prices)) {
  const docs = await c.fetch('*[_type == "tour" && slug[_key == "en"][0].value.current == $slug]', { slug });
  if (docs.length !== 1) throw new Error(`${slug}: ${docs.length} documents (a draft?)`);
  const doc = docs[0];
  if (await c.getDocument(`drafts.${doc._id}`)) throw new Error(`drafts.${doc._id} exists: handle it first`);
  if (doc.tourMode !== 'private' || doc.priceFrom !== EXPECTED[slug]) throw new Error(`${slug}: ${doc.tourMode}, priceFrom ${doc.priceFrom}`);
  const set = {
    groupPrices: ['en', 'es', 'ja'].map((lang) => ({
      _key: lang, _type: 'groupPriceLang', lang,
      bands: [2, 4, 6, 8].map((n) => ({ _key: `p${n}`, _type: 'groupPriceBand', minPax: n, maxPax: n, perPerson: p[lang][n] })),
    })),
    groupPricesSource: `${p.code} · priced from the page 2026-12-06 (summer rates, two to a room)`,
    priceFrom: p.en[8],
    'guideLanguagePrices.es': p.es[8],
    'guideLanguagePrices.ja': p.ja[8],
  };
  plan.push({ doc, set });
  console.log(`${doc._id} ${slug}\n  From ${doc.priceFrom} → ${p.en[8]} · ES ${doc.guideLanguagePrices?.es} → ${p.es[8]} · JA ${doc.guideLanguagePrices?.ja} → ${p.ja[8]} · EN 2/4/6/8: ${[2, 4, 6, 8].map((n) => p.en[n]).join('/')}`);
}
console.log(`${plan.length} packages`);
if (!apply) { console.log('dry run'); process.exit(0); }
await writeRollback(c, plan.map((x) => x.doc._id), 'before-package-group-prices');
let tx = c.transaction();
for (const { doc, set } of plan) tx = tx.patch(doc._id, { ifRevisionID: doc._rev, set });
await tx.commit();
console.log('APPLIED');
