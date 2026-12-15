// Lake Nasser cruise pages: programme wording, EN/ES/JA (owner approved 15 Dec 2026).
// Every string comes from the locked copy file. Dry run by default; --apply writes both pages in one transaction.
// Run from the repo root: node scripts/lake-nasser-programme-apply.mjs
import fs from 'node:fs';
import 'dotenv/config';
import { createClient } from '@sanity/client';

const APPLY = process.argv.includes('--apply');
const COPY = 'docs/lake-nasser-programme-copy-2026-12-15.md';
const copy = fs.readFileSync(COPY, 'utf8');
if (!/^Status: LOCKED\./m.test(copy)) throw new Error('copy file is not locked');
const token = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN;
if (!token) throw new Error('no write token');
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', token, useCdn: false });

const LANGS = ['en', 'es', 'ja'];
const one = (s, re) => { const m = [...s.matchAll(re)]; if (m.length !== 1) throw new Error(`expected one ${re}, found ${m.length}`); return m[0][1]; };
const section = (head) => { const p = copy.split(/^#{2,3} /m).filter((x) => x.startsWith(head + '.')); if (p.length !== 1) throw new Error(`section ${head}`); return p[0]; };
const pair = (head, l) => { const s = section(head), L = l.toUpperCase(); return [one(s, new RegExp(`^${L} now: (.*)$`, 'gm')), one(s, new RegExp(`^${L} new: (.*)$`, 'gm'))]; };
const note = (l) => { const s = section('A'), L = l.toUpperCase(); return { lead: one(s, new RegExp(`^${L} lead: (.*)$`, 'gm')), text: one(s, new RegExp(`^${L} text: (.*)$`, 'gm')) }; };

const A = 'wp-page-90443', B = 'wp-page-90425';
// [page, copy section, day (0 = intro), where]
const EDITS = [[A, 'B1', 1, 'title'], [A, 'B2', 1, 'body'], [A, 'B3', 1, 'overnight'], [A, 'B4', 2, 'body'], [B, 'C1', 1, 'body'], [B, 'C2', 2, 'body'], [B, 'C3', 0, 'worthKnowing']];

const docs = await client.fetch('*[_id in $ids]', { ids: [A, B] });
const drafts = await client.fetch('count(*[_id in $ids])', { ids: [`drafts.${A}`, `drafts.${B}`] });
if (docs.length !== 2) throw new Error('expected two pages');
if (drafts) throw new Error('a draft exists: check it first');

const log = [], sets = { [A]: {}, [B]: {} };
for (const doc of docs) for (const l of LANGS) {
  const rows = doc.itineraryIntro.filter((x) => x.lang === l);
  if (rows.length !== 1) throw new Error(`${doc._id} intro ${l}`);
  const intro = rows[0], ip = `itineraryIntro[_key=="${intro._key}"]`;
  if (intro.daysNote?.text) throw new Error(`${doc._id} ${l} already has a note`);
  sets[doc._id][`${ip}.daysNote`] = note(l);
  log.push([doc._id, l, 'note above Day 1', '(none)', `${note(l).lead} ${note(l).text}`]);
  for (const [id, head, dayNo, where] of EDITS.filter((e) => e[0] === doc._id)) {
    const [was, now] = pair(head, l);
    if (!dayNo) {
      if (intro.worthKnowing.filter((x) => x === was).length !== 1) throw new Error(`${head} ${l} text not found`);
      sets[id][`${ip}.worthKnowing`] = intro.worthKnowing.map((x) => (x === was ? now : x));
    } else {
      const ds = doc.itineraryDays.filter((x) => x.lang === l && x.day === dayNo);
      if (ds.length !== 1) throw new Error(`${head} ${l} day`);
      const d = ds[0], dp = `itineraryDays[_key=="${d._key}"]`;
      if (where === 'body') {
        const hits = d.body.flatMap((b) => b.children.filter((c) => c.text.split(was).length === 2).map((c) => [b, c]));
        if (hits.length !== 1) throw new Error(`${head} ${l} sentence found ${hits.length} times`);
        const [b, c] = hits[0];
        sets[id][`${dp}.body[_key=="${b._key}"].children[_key=="${c._key}"].text`] = c.text.replace(was, () => now);
      } else {
        if (d[where] !== was) throw new Error(`${head} ${l}: page has "${d[where]}"`);
        sets[id][`${dp}.${where}`] = now;
      }
    }
    log.push([id, l, `${head} ${dayNo ? `Day ${dayNo} ${where}` : 'Worth knowing'}`, was, now]);
  }
}
for (const [id, l, w, was, now] of log) console.log(`\n${id} ${l.toUpperCase()} ${w}\n  - ${was}\n  + ${now}`);
for (const id of [A, B]) console.log(`\n${id}: ${Object.keys(sets[id]).length} fields`);

// Sanity checks the patch paths itself without writing.
const tx = () => docs.reduce((t, d) => t.patch(d._id, (p) => p.ifRevisionId(d._rev).set(sets[d._id])), client.transaction());
const strip = ({ _rev, _updatedAt, _system, ...d }) => d;
const leaves = (v, p = '', o = {}) => { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) leaves(x, `${p}/${k}`, o); else o[p] = v; return o; };
const check = (after) => {
  for (const d of docs) {
    const a = leaves(strip(d)), b = leaves(strip(after.find((x) => x._id === d._id)));
    const diff = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]);
    const want = d._id === A ? 4 * 3 + 2 * 3 : 3 * 3 + 2 * 3;
    console.log(`${d._id}: ${diff.length} values differ, ${want} expected`);
    if (diff.length !== want) throw new Error(`unexpected changes: ${diff.join(', ')}`);
  }
};
check(await tx().commit({ dryRun: true, returnDocuments: true }));
if (!APPLY) { console.log('\nDRY RUN: nothing written.'); process.exit(0); }

const file = `migration/rollback/lake-nasser-programme.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
fs.writeFileSync(file, JSON.stringify(docs, null, 2), { flag: 'wx' });
console.log(`rollback: ${file}`);
await tx().commit({ visibility: 'sync' });
check(await client.fetch('*[_id in $ids]', { ids: [A, B] }));
console.log('APPLIED and read back.');
