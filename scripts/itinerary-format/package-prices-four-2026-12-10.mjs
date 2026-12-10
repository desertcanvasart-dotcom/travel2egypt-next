/**
 * Prices for 4 packages (owner, 10 Dec 2026: "Yes, apply the 4"), from review/package-pricing-9-2026-12-09.md:
 * Autoura rates + 30% margin, plans read from each page, summer rates, two to a room, no flights.
 * Prices for 2, 4, 6 and 8 people per guide language; From = 8 people.
 *   node --env-file=.env scripts/itinerary-format/package-prices-four-2026-12-10.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const P = {
  'tour.cairo-weekend-city-break-2-nights-3-days': ['T2E-PKG-49 (plan from page)', { en: [571, 467, 425, 404], es: [605, 484, 436, 412], ja: [655, 509, 453, 425] }],
  'tour.marriott-mena-house-4-days-stay': ['T2E-PKG-49 (plan from page)', { en: [1041, 942, 905, 886], es: [1063, 953, 912, 892], ja: [1096, 970, 923, 900] }],
  'wp-page-86855': ['T2E-PKG-66 (plan from page)', { en: [1890, 1681, 1590, 1546], es: [1956, 1714, 1612, 1563], ja: [2056, 1764, 1645, 1588] }],
  'wp-page-90411': ['T2E-PKG-66 (plan from page)', { en: [1042, 910, 856, 831], es: [1086, 933, 871, 842], ja: [1153, 966, 893, 859] }],
};
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const docs = [];
for (const [id, [code, p]] of Object.entries(P)) {
  const d = await c.getDocument(id);
  if (!d) throw new Error(`missing ${id}`);
  if (await c.getDocument(`drafts.${id}`)) throw new Error(`draft exists: ${id}`);
  if (d.priceFrom || d.groupPrices) throw new Error(`already priced: ${id}`);
  const set = {
    priceFrom: p.en[3],
    guideLanguagePrices: { _type: 'object', es: p.es[3], ja: p.ja[3] },
    groupPrices: ['en', 'es', 'ja'].map((lang) => ({ _key: lang, _type: 'groupPriceLang', lang,
      bands: [2, 4, 6, 8].map((n, i) => ({ _key: `p${n}`, _type: 'groupPriceBand', minPax: n, maxPax: n, perPerson: p[lang][i] })) })),
    groupPricesSource: `${code} · priced from the page 2026-12-09 (summer rates, two to a room)`,
  };
  console.log(id, 'From', set.priceFrom, 'ES', p.es[3], 'JA', p.ja[3]);
  docs.push([d, set]);
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, docs.map(([d]) => d._id), 'before-package-prices-four');
const tx = c.transaction();
for (const [d, set] of docs) tx.patch(d._id, (x) => x.ifRevisionId(d._rev).set(set));
await tx.commit();
console.log('APPLIED');
