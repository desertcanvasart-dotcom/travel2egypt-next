/**
 * Owner, 6 Dec 2026 ("Yes, apply them"): From prices without the domestic flights, after the flights moved to
 * Not included. Five tours: old price minus EGP 10,000 per flight (Autoura fare, €171.62) x 1.30 margin, rounded to €5.
 * Luxor by plane: ground cost estimate (Autoura lines, 2 sharing), as the deduction would fall below cost.
 * The 7-day tour (wp-page-136519) keeps €1,290. ES/JA keep their guide-language difference.
 *   node --env-file=<.env> scripts/itinerary-format/prices-without-flights-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

// id: [[en, es, ja] before, [en, es, ja] after]
const PRICES = {
  'tour.02-day-luxor-tour-by-plane-from-cairo': [[565, 587, 601], [395, 417, 431]],
  'wp-page-237732': [[1850, 1917, 1957], [1405, 1472, 1512]],
  'wp-page-89376': [[2210, 2300, 2353], [1985, 2075, 2128]],
  'wp-page-86836': [[3125, 3226, 3286], [2680, 2781, 2841]],
  'wp-page-113004': [[3780, 3914, 3995], [3335, 3469, 3550]],
  'wp-page-89353': [[4175, 4354, 4462], [3505, 3684, 3792]],
};
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const tx = c.transaction();
for (const [id, [before, [en, es, ja]]] of Object.entries(PRICES)) {
  if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists`);
  const d = await c.getDocument(id);
  const now = [d.priceFrom, d.guideLanguagePrices?.es, d.guideLanguagePrices?.ja];
  if (now.join() !== before.join()) throw new Error(`${id}: live ${now}, expected ${before}`);
  if (d.priceTiers?.length || d.basePrice) throw new Error(`${id}: has tiers or a base price`);
  console.log(id, now.join(' / '), '→', [en, es, ja].join(' / '));
  tx.patch(id, (p) => p.ifRevisionId(d._rev).set({ priceFrom: en, 'guideLanguagePrices.es': es, 'guideLanguagePrices.ja': ja }));
}
// Report any published text that repeats an old figure; nothing is edited here.
const old = Object.values(PRICES).flatMap(([b]) => b).filter((n) => n > 1000);
const re = new RegExp(`(€|EUR)\\s?(${old.map((n) => `${Math.floor(n / 1000)}[.,]?${String(n % 1000).padStart(3, '0')}`).join('|')}|565)\\b|\\b(${old.map((n) => `${Math.floor(n / 1000)}[.,]?${String(n % 1000).padStart(3, '0')}`).join('|')})\\s?(€|EUR|ユーロ)`);
const walk = (n, p, id) => { if (typeof n === 'string') { if (re.test(n)) console.log('TEXT', id, p, n.match(re)[0]); } else if (n && typeof n === 'object') for (const k in n) walk(n[k], `${p}.${n[k]?._key ?? k}`, id); };
for (const d of await c.fetch('*[_type in ["tour","tourLanding","article","guideArticle","page","faq"] && !(_id in path("drafts.**"))]')) walk(d, '', d._id);

if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, Object.keys(PRICES), 'before-prices-without-flights');
await tx.commit();
console.log('APPLIED');
