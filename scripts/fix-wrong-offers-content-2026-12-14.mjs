/**
 * Content side of the "wrong offers" fix (audit, 14 Dec 2026). Production dataset.
 *  1. wp-page-86875 (Nile cruise + Hurghada, 15 days): the EN search title and
 *     description still said 14 days.
 *  2. 24 Spanish monument bodies link "Saqqara {Sakkara}" to the ENGLISH /guide/giza.
 *     → the Spanish Saqqara necropolis page, anchor text "Saqqara".
 * Snapshots every doc it touches to migration/rollback/ first.
 *   node scripts/fix-wrong-offers-content-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const PID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'ufallvd2';
const TOKEN = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN;
const API = `https://${PID}.api.sanity.io/v2024-05-23/data`;
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const q = async (groq) =>
  (await (await fetch(`${API}/query/production?perspective=published&query=${encodeURIComponent(groq)}`, { headers: H })).json()).result;

const SAQQARA_ES = '/es/wiki/monuments/la-necropolis-de-saqqara';
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const mutations = [];
const snapshots = [];

// 1. Hurghada search title / description
const hur = await q(`*[_id=="wp-page-86875"][0]`);
if (hur.durationDays !== 15) throw new Error('86875 is no longer 15 days; check before editing');
const t = hur.seo?.metaTitle?.find((x) => x._key === 'en');
const d = hur.seo?.metaDescription?.find((x) => x._key === 'en');
if (t?.value.includes('14 Days') && d?.value.startsWith('A 14-day')) {
  snapshots.push(hur);
  mutations.push({
    patch: {
      id: hur._id,
      ifRevisionID: hur._rev,
      set: {
        'seo.metaTitle[_key=="en"].value': t.value.replace('14 Days', '15 Days'),
        'seo.metaDescription[_key=="en"].value': d.value.replace('A 14-day', 'A 15-day'),
      },
    },
  });
} else console.log('86875: nothing to change');

// 2. Spanish "Saqqara {Sakkara}" → Spanish Saqqara page
const docs = await q(`*[!(_id in path("drafts.**")) && "/guide/giza" in body[_key=="es"][0].value[].markDefs[].href]`);
let links = 0;
for (const doc of docs) {
  const es = doc.body.find((b) => b._key === 'es');
  const selfSlug = doc.slug?.find((s) => s._key === 'es')?.value?.current;
  const value = structuredClone(es.value);
  let touched = 0;
  for (const block of value) {
    for (const def of block.markDefs ?? []) {
      if (def.href !== '/guide/giza') continue;
      const spans = (block.children ?? []).filter((c) => (c.marks ?? []).includes(def._key));
      if (spans.length !== 1 || spans[0].text !== 'Saqqara {Sakkara}') throw new Error(`${doc._id}: unexpected anchor ${JSON.stringify(spans.map((s) => s.text))}`);
      spans[0].text = 'Saqqara';
      if (SAQQARA_ES.endsWith(`/${selfSlug}`)) {
        // The Saqqara page itself: drop the link, keep the word.
        spans[0].marks = spans[0].marks.filter((m) => m !== def._key);
        block.markDefs = block.markDefs.filter((m) => m._key !== def._key);
      } else def.href = SAQQARA_ES;
      touched++;
    }
  }
  if (!touched) continue;
  links += touched;
  snapshots.push(doc);
  mutations.push({ patch: { id: doc._id, ifRevisionID: doc._rev, set: { 'body[_key=="es"].value': value } } });
}
console.log(`docs with the Saqqara link: ${docs.length}, links fixed: ${links}, mutations: ${mutations.length}`);

if (!APPLY) { console.log('dry run — pass --apply to write'); process.exit(0); }
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/wrong-offers-content.before.${stamp}.json`;
writeFileSync(file, JSON.stringify(snapshots, null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production?returnIds=true`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 500));
console.log('applied', out.results.length, 'transaction', out.transactionId);
