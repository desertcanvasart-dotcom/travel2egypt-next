/**
 * The USA and Canada articles link to their country tour pages (audit, 14 Dec
 * 2026: both country pages had no incoming link). The link is put on words the
 * article already has; no copy is added. Production dataset; snapshots first.
 *   node scripts/country-article-links-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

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
const key = () => randomBytes(6).toString('hex');

const JOBS = [
  { article: 'wp-post-135096-en', phrase: 'US-departure Egypt packages', target: 'tourLanding.egypt-tours-from-usa' },
  { article: 'wp-post-155033-en', phrase: 'Canada-to-Egypt trips', target: 'tourLanding.egypt-tours-from-canada' },
];

const mutations = [];
const snapshots = [];
for (const job of JOBS) {
  const [doc, target] = await Promise.all([q(`*[_id=="${job.article}"][0]`), q(`*[_id=="${job.target}"][0]{_id}`)]);
  if (!doc || !target) throw new Error(`missing ${job.article} or ${job.target}`);
  if (JSON.stringify(doc.body).includes(job.target)) {
    console.log(`${job.article}: already links to ${job.target}`);
    continue;
  }
  const hits = doc.body.filter((b) => b._type === 'block' && (b.children || []).some((c) => (c.text || '').includes(job.phrase)));
  if (hits.length !== 1) throw new Error(`${job.article}: phrase found in ${hits.length} blocks`);
  const block = structuredClone(hits[0]);
  const i = block.children.findIndex((c) => (c.text || '').includes(job.phrase));
  const span = block.children[i];
  if ((span.marks || []).some((m) => (block.markDefs || []).some((d) => d._key === m))) throw new Error(`${job.article}: phrase is already inside a link`);
  const at = span.text.indexOf(job.phrase);
  const markKey = key();
  const parts = [
    { ...span, _key: key(), text: span.text.slice(0, at) },
    { ...span, _key: key(), text: job.phrase, marks: [...(span.marks || []), markKey] },
    { ...span, _key: key(), text: span.text.slice(at + job.phrase.length) },
  ].filter((p) => p.text.length > 0);
  block.children.splice(i, 1, ...parts);
  block.markDefs = [...(block.markDefs || []), { _key: markKey, _type: 'internalLink', reference: { _type: 'reference', _ref: job.target } }];
  const before = hits[0].children.map((c) => c.text).join('');
  const after = block.children.map((c) => c.text).join('');
  if (before !== after) throw new Error('text changed');
  snapshots.push(doc);
  mutations.push({ patch: { id: doc._id, ifRevisionID: doc._rev, set: { [`body[_key=="${block._key}"]`]: block } } });
  console.log(`${job.article}: "${job.phrase}" → ${job.target}`);
}

if (!APPLY) {
  console.log(`dry run, ${mutations.length} mutations; pass --apply to write`);
  process.exit(0);
}
if (!mutations.length) process.exit(0);
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/country-article-links.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(snapshots, null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied', out.results.length, 'transaction', out.transactionId);
