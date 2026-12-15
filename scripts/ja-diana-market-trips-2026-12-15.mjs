/**
 * The Japanese Diana Market article was missed when the market articles got
 * their Cairo trips, so it still shows a Western Desert safari. Gives it the
 * same three trips as the English article. Only endTours changes.
 *   node scripts/ja-diana-market-trips-2026-12-15.mjs [--apply]
 */
import 'dotenv/config';
import { writeFileSync } from 'node:fs';

const API = 'https://ufallvd2.api.sanity.io/v2024-10-01/data';
const H = { Authorization: `Bearer ${process.env.SANITY_PRODUCTION_API_WRITE_TOKEN}`, 'Content-Type': 'application/json' };
const post = async (path, body) => {
  const r = await fetch(`${API}/${path}`, { method: 'POST', headers: H, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(JSON.stringify(j));
  return j;
};
const docs = (await post('query/production?perspective=raw', {
  query: `*[_type == "article" && slug.current in ["antique-market-in-cairo-the-diana-market", "kairo-no-daiana-maketto"]]{_id, _rev, language, "slug": slug.current, title, endTours, "tours": endTours[]->{"s": slug[_key=="en"][0].value.current, hidden}}`,
})).result;
const en = docs.find((d) => d.language === 'en' && !d._id.startsWith('drafts.'));
const ja = docs.find((d) => d.language === 'ja' && !d._id.startsWith('drafts.'));
if (docs.some((d) => d._id === `drafts.${ja._id}`)) throw new Error('Unpublished draft exists, stop');
if (en.endTours?.length !== 3 || en.tours.some((t) => t.hidden)) throw new Error('English picks not as expected');
if (ja.endTours?.length) throw new Error('Japanese article already has picks');
console.log(ja.slug, '→', en.tours.map((t) => t.s).join(', '));
if (!process.argv.includes('--apply')) { console.log('Dry run: nothing written.'); process.exit(0); }
const file = `migration/rollback/ja-diana-market-trips.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify([{ _id: ja._id, _rev: ja._rev, endTours: ja.endTours ?? null }], null, 2));
await post('mutate/production', { mutations: [{ patch: { id: ja._id, ifRevisionID: ja._rev, set: { endTours: en.endTours } } }] });
console.log(`Applied. Snapshot: ${file}`);
