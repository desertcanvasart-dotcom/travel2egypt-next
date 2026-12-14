// Owner, 14 Dec 2026: link the 3-night small boat from the Lake Nasser guide
// (blog article, EN/ES/JA). The end cards allow at most 3 trips (schema max 3)
// and already hold three, so the link goes inline instead: the bold
// "Three nights" / "Tres noches" / "3泊" that opens the paragraph on three-night
// trips (body[28]) links to tour.lake-nasser-boat-safari-abu-simbel-to-aswan.
// Also removes a 4th end card added earlier the same day by a first version of
// this script. Dry run by default; --apply writes, with a snapshot.
import 'dotenv/config';
import { createClient } from '@sanity/client';
import { writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const APPLY = process.argv.includes('--apply');
const ROLLBACK_DIR = '/Users/islamhussein/t2e/migration/rollback';
const THREE = 'tour.lake-nasser-boat-safari-abu-simbel-to-aswan';
const DOCS = { 'wp-post-145378-en': 'Three nights', 'wp-post-155359-es': 'Tres noches', 'wp-post-170181-ja': '3泊' };

const c = createClient({
  projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false,
  token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN,
});

const docs = await c.fetch('*[_id in $ids]{_id,_rev,endTours,body}', { ids: Object.keys(DOCS) });
if (docs.length !== 3) throw new Error(`expected 3 docs, got ${docs.length}`);
const plan = [];
for (const d of docs) {
  const phrase = DOCS[d._id];
  const set = {};
  const end = d.endTours || [];
  if (end.some((r) => r._ref === THREE)) set.endTours = end.filter((r) => r._ref !== THREE);
  const i = d.body.findIndex((b) => b._type === 'block' && b.children?.[0]?.text === phrase);
  if (i === -1) throw new Error(`${d._id}: paragraph starting "${phrase}" not found`);
  const block = d.body[i];
  const linked = (block.markDefs || []).some((m) => m._type === 'internalLink' && m.reference?._ref === THREE);
  if (!linked) {
    const key = randomBytes(6).toString('hex');
    const next = structuredClone(block);
    next.markDefs = [...(next.markDefs || []), { _key: key, _type: 'internalLink', reference: { _type: 'reference', _ref: THREE } }];
    next.children[0].marks = [...(next.children[0].marks || []), key];
    set[`body[_key=="${block._key}"]`] = next;
  }
  console.log(d._id, `paragraph ${i}`, linked ? 'already linked' : 'link added', set.endTours ? '; 4th end card removed' : '');
  if (Object.keys(set).length) plan.push({ d, set });
}
if (!APPLY) { console.log(`dry run: ${plan.length} to change. Re-run with --apply.`); process.exit(0); }
if (plan.length) {
  mkdirSync(ROLLBACK_DIR, { recursive: true });
  const f = `${ROLLBACK_DIR}/lake-nasser-3-night-inline-link.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  writeFileSync(f, JSON.stringify(plan.map((p) => ({ _id: p.d._id, _rev: p.d._rev, endTours: p.d.endTours, body: p.d.body })), null, 2));
  console.log('snapshot', f);
  const tx = c.transaction();
  for (const p of plan) tx.patch(p.d._id, (x) => x.ifRevisionId(p.d._rev).set(p.set));
  await tx.commit();
}
console.log(`applied: ${plan.length}`);
