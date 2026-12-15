/**
 * Leftovers from the linking audit (owner "Yes, fix them", 15 Dec 2026):
 *  - the Sataya day trip recommends the overnight trip first;
 *  - six links in live guide articles still used retired trips' addresses. Five
 *    sat on unrelated words (an automatic linker's matches), so the link goes and
 *    the words stay; one opens the right page and gets its current address.
 * No visible text changes. Snapshots every document first.
 *   node scripts/retired-links-and-sataya-2026-12-15.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const API = 'https://ufallvd2.api.sanity.io/v2024-10-01/data';
const H = { Authorization: `Bearer ${process.env.SANITY_PRODUCTION_API_WRITE_TOKEN}`, 'Content-Type': 'application/json' };
const q = async (groq) => {
  const j = await (await fetch(`${API}/query/production?perspective=raw&query=${encodeURIComponent(groq)}`, { headers: H })).json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
};

const SATAYA = 'tour.sataya-reef-marsa-alam-dolphin-house';
const PICKS = ['wp-page-154883', 'wp-page-115615', 'tour.group-snorkeling-adventure-in-marsa-alam', 'wp-page-135878'];
// [document, language, block, link, words the link sits on, new address or null to unlink]
const LINKS = [
  ['wp-page-59287', 'es', '000000000022', '00000000001f', 'Aeropuerto Internacional de El Cairo', '/es/traslado-privado-del-aeropuerto-de-el-cairo-al-hotel'],
  ['wp-page-59655', 'es', '000000000039', '000000000031', 'desierto del oasis', null],
  ['wp-page-60231', 'en', '000000000034', '00000000002b', 'Tour', null],
  ['wp-page-78399', 'en', '000000000016', '000000000013', 'departures to Cairo', null],
  ['wp-page-78399', 'es', '000000000011', '00000000000e', 'las 150 LE por', null],
  ['wp-page-78784', 'en', '000000000020', '00000000001d', 'transfer', null],
];

const ids = [SATAYA, ...new Set(LINKS.map((l) => l[0]))];
const drafts = await q(`*[_id in ${JSON.stringify(ids.map((i) => `drafts.${i}`))}]._id`);
if (drafts.length) throw new Error(`Unpublished drafts exist, stop: ${drafts.join(', ')}`);
const before = await q(`*[_id in ${JSON.stringify(ids)}]`);
if (before.length !== ids.length) throw new Error('A document is missing');
const picks = await q(`*[_id in ${JSON.stringify(PICKS)} && _type == "tour" && hidden != true]{_id, "t": title[_key=="en"][0].value}`);
if (picks.length !== PICKS.length) throw new Error('A recommended tour is missing or retired');

const text = (doc) => JSON.stringify((doc.body ?? []).map((l) => l.value.map((b) => (b.children ?? []).map((c) => c.text).join(''))));
const docs = structuredClone(before);
for (const [id, lang, block, link, words, href] of LINKS) {
  const b = docs.find((d) => d._id === id).body.find((l) => l._key === lang).value.find((x) => x._key === block);
  const on = b.children.filter((c) => c.marks?.includes(link)).map((c) => c.text).join('');
  if (on !== words) throw new Error(`${id} ${lang}: link sits on "${on}", expected "${words}"`);
  if (href) b.markDefs.find((m) => m._key === link).href = href;
  else {
    b.markDefs = b.markDefs.filter((m) => m._key !== link);
    for (const c of b.children) c.marks = c.marks?.filter((m) => m !== link);
  }
  console.log(`${id} ${lang}: "${words}" → ${href ?? 'link removed, words kept'}`);
}
docs.forEach((d, i) => { if (text(d) !== text(before[i])) throw new Error(`Text changed in ${d._id}`); });
console.log(`${SATAYA} recommends:`);
PICKS.forEach((p, i) => console.log(`  ${i + 1}. ${picks.find((x) => x._id === p).t}`));

const mutations = docs.map((d, i) => ({
  patch: {
    id: d._id,
    ifRevisionID: before[i]._rev,
    set: d._id === SATAYA ? { relatedTours: PICKS.map((p, n) => ({ _type: 'reference', _ref: p, _key: `rts${n}` })) } : { body: d.body },
  },
}));
if (!APPLY) { console.log('\nDry run: nothing written. Add --apply.'); process.exit(0); }
mkdirSync('migration/rollback', { recursive: true });
const file = `migration/rollback/retired-links-and-sataya.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(before, null, 2));
const r = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const j = await r.json();
if (!r.ok) throw new Error(JSON.stringify(j));
console.log(`\nApplied ${j.results.length} documents. Snapshot: ${file}`);
