// Owner, 14 Dec 2026 (audit part 4): "Egypt itinerary 7 days" shows the
// English article "Seven Days in Egypt" ~3,000 times a month with 0 clicks.
// Sets its search title (seo.metaTitle) to name the route; the page heading
// is unchanged. The article has no costs, so the title promises none.
// The description is rewritten from the article too (second run, same day).
// Dry run by default; --apply writes, with a snapshot.
import 'dotenv/config';
import { createClient } from '@sanity/client';
import { writeFileSync, mkdirSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const ROLLBACK_DIR = '/Users/islamhussein/t2e/migration/rollback';
const ID = 'wp-post-136621-en';
const TITLE = '7-Day Egypt Itinerary: Cairo, Aswan, Luxor & the Nile';
// Owner, same day: the description was generic WordPress text; now the route, from the article itself.
const DESC = "A day-by-day first week in Egypt: Giza and the GEM, a flight to Aswan and Philae, Abu Simbel or a slow Aswan day, Luxor's two banks, and what to leave out.";

const c = createClient({
  projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false,
  token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN,
});
const d = await c.fetch('*[_id==$id][0]{_id,_rev,title,seo}', { id: ID });
if (!d) throw new Error('article not found');
console.log(`${ID} "${d.title}": metaTitle "${d.seo?.metaTitle ?? ''}" → "${TITLE}"`);
console.log(`metaDescription "${d.seo?.metaDescription ?? ''}" → "${DESC}"`);
if (d.seo?.metaTitle === TITLE && d.seo?.metaDescription === DESC) { console.log('already set'); process.exit(0); }
if (!APPLY) { console.log('dry run. Re-run with --apply.'); process.exit(0); }
mkdirSync(ROLLBACK_DIR, { recursive: true });
const f = `${ROLLBACK_DIR}/seven-day-article-title.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(f, JSON.stringify(d, null, 2));
console.log('snapshot', f);
await c.patch(ID).ifRevisionId(d._rev).set({ 'seo.metaTitle': TITLE, 'seo.metaDescription': DESC }).commit();
console.log('applied');
