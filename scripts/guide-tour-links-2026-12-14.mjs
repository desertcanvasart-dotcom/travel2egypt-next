/**
 * Hand-set "end tours" on the guides and articles that already bring visitors
 * but offered no matching tour (audit, 14 Dec 2026). Production dataset.
 * Only fills pages whose endTours is empty; snapshots every doc first.
 *   node scripts/guide-tour-links-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const TOKEN = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN;
const API = 'https://ufallvd2.api.sanity.io/v2024-05-23/data';
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const q = async (groq) => {
  const url = `${API}/query/production?perspective=published&query=${encodeURIComponent(groq)}`;
  const j = await (await fetch(url, { headers: H })).json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
};

// EN tour slugs, in display order (max 3).
const SINAI = [
  'private-tour-2-days-1-night-trip-to-saint-catherine-from-cairo',
  'mount-sinai-and-st-catherine-full-day-tour-from-sharm',
];
const SIWA = [
  'siwa-oasis-adventure-tour',
  '3-day-siwa-journey-from-alexandria',
  'desert-horizons-7-day-bahariya-siwa-oasis-tour',
];
const SATAYA = ['sataya-reef-marsa-alam-dolphin-house', 'overnight-sataya-dolphin-reef-safari'];
const MARKETS = [
  'cairo-private-car-and-guide',
  'private-tour-the-grand-old-cairo-tour',
  'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
];

const cityGuide = (city) =>
  `(_type=="city" && slug[_key=="en"][0].value.current=="${city}") || (_type=="guideArticle" && parentCity->slug[_key=="en"][0].value.current=="${city}")`;

const GROUPS = [
  { name: 'Saint Catherine guide (city + articles)', tours: SINAI, filter: cityGuide('saint-catherine') },
  { name: 'Siwa guide (city + articles)', tours: SIWA, filter: cityGuide('siwa-oasis') },
  { name: 'Sataya Reef guide', tours: SATAYA, filter: `_id=="guideArticle.marsa-alam.sataya-reef"` },
  {
    name: 'Cairo market articles (Ataba, Diana)',
    tours: MARKETS,
    filter: `_id in ["wp-post-153035-en","wp-post-154201-es","wp-post-167185-ja","wp-post-205297-en","wp-post-249366-es"]`,
  },
];

const allSlugs = [...new Set(GROUPS.flatMap((g) => g.tours))];
const tours = await q(
  `*[_type=="tour" && !(_id in path("drafts.**")) && hidden!=true && slug[_key=="en"][0].value.current in ${JSON.stringify(allSlugs)}]{_id,"s":slug[_key=="en"][0].value.current}`,
);
const idOf = Object.fromEntries(tours.map((t) => [t.s, t._id]));
for (const s of allSlugs) if (!idOf[s]) throw new Error(`tour not found or hidden: ${s}`);

const mutations = [];
const snapshots = [];
for (const g of GROUPS) {
  const docs = await q(`*[!(_id in path("drafts.**")) && (${g.filter})]`);
  let set = 0;
  let skipped = 0;
  for (const d of docs) {
    if (d.endTours?.length) {
      skipped++;
      continue;
    }
    snapshots.push(d);
    const refs = g.tours.map((s, i) => ({ _type: 'reference', _ref: idOf[s], _key: `gtl${i}${idOf[s].replace(/[^a-zA-Z0-9]/g, '').slice(-10)}` }));
    mutations.push({ patch: { id: d._id, ifRevisionID: d._rev, set: { endTours: refs } } });
    set++;
  }
  console.log(`${g.name}: ${docs.length} docs, set ${set}, already had picks ${skipped}`);
}

if (!APPLY) {
  console.log(`dry run, ${mutations.length} mutations; pass --apply to write`);
  process.exit(0);
}
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/guide-tour-links.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(snapshots, null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied', out.results.length, 'transaction', out.transactionId);
