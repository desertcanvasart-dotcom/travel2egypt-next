// Owner, 14 Dec 2026: the Lake Nasser guide (blog article, EN/ES/JA) links the
// 4-night small boat in its end cards but not the 3-night one. Adds
// tour.lake-nasser-boat-safari-abu-simbel-to-aswan (/lake-nasser-by-small-boat-3-nights)
// right after the 4-night card. Dry run by default; --apply writes.
import 'dotenv/config';
import { createClient } from '@sanity/client';
import { writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const APPLY = process.argv.includes('--apply');
const ROLLBACK_DIR = '/Users/islamhussein/t2e/migration/rollback';
const DOCS = ['wp-post-145378-en', 'wp-post-155359-es', 'wp-post-170181-ja'];
const FOUR = 'tour.lake-nasser-by-small-boat-4-nights';
const THREE = 'tour.lake-nasser-boat-safari-abu-simbel-to-aswan';

const c = createClient({
  projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false,
  token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN,
});

const docs = await c.fetch('*[_id in $ids]{_id,_rev,endTours}', { ids: DOCS });
if (docs.length !== DOCS.length) throw new Error(`expected ${DOCS.length} docs, got ${docs.length}`);
const plan = [];
for (const d of docs) {
  const list = d.endTours || [];
  if (list.some((r) => r._ref === THREE)) { console.log(d._id, 'already links the 3-night boat'); continue; }
  const i = list.findIndex((r) => r._ref === FOUR);
  const at = i === -1 ? list.length : i + 1;
  const next = [...list];
  next.splice(at, 0, { _key: randomBytes(6).toString('hex'), _type: 'reference', _ref: THREE });
  plan.push({ d, next });
  console.log(d._id, list.map((r) => r._ref).join(', '), '→ insert at', at);
}
if (!APPLY) { console.log(`dry run: ${plan.length} to change. Re-run with --apply.`); process.exit(0); }
if (plan.length) {
  mkdirSync(ROLLBACK_DIR, { recursive: true });
  const f = `${ROLLBACK_DIR}/lake-nasser-3-night-link.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  writeFileSync(f, JSON.stringify(plan.map((p) => ({ _id: p.d._id, _rev: p.d._rev, endTours: p.d.endTours })), null, 2));
  console.log('snapshot', f);
  const tx = c.transaction();
  for (const p of plan) tx.patch(p.d._id, (x) => x.ifRevisionId(p.d._rev).set({ endTours: p.next }));
  await tx.commit();
}
console.log(`applied: ${plan.length}`);
