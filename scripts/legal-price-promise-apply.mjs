/**
 * Price promise: Terms and Disclaimer clauses (Part 1 of the locked copy).
 * Locked copy: docs/pain-point-promises-copy-2026-12-15.md (owner, 15 Dec 2026).
 * Part 2 of that file (hub promises) is NOT written by this script.
 *
 * Every string is read from the locked file. "Now" must equal the live text, else abort.
 * The surcharge section keeps its heading block and its first and last blocks (new text);
 * the five reason blocks between them are removed. Bold phrases that survive stay bold.
 * Both pages' lastUpdated is set to the day of the apply.
 *
 *   node scripts/legal-price-promise-apply.mjs           # dry run, writes nothing
 *   node scripts/legal-price-promise-apply.mjs --apply   # only after owner approval of the diff + legal read
 */
import 'dotenv/config';
import fs from 'node:fs';
import { createClient } from '@sanity/client';
import { lintText } from './content-lint/index.mjs';
import { numericGate } from './content-lint/numeric-gate.mjs';

const APPLY = process.argv.includes('--apply');
const COPY = 'docs/pain-point-promises-copy-2026-12-15.md';
const LANG = { English: 'en', Spanish: 'es', Japanese: 'ja' };
const locked = fs.readFileSync(COPY, 'utf8');
if (!/^\*\*Status: LOCKED/m.test(locked)) throw new Error(`${COPY} is not LOCKED — refusing`);

// Reads { en, es, ja } of one label ("New", "Now (heading)", …) from a section of the locked file.
function pick(sec, label) {
  const body = locked.split(`\n### ${sec}. `)[1]?.split(/\n### |\n---\n/)[0];
  if (!body) throw new Error(`section ${sec} missing`);
  const out = {};
  for (const part of body.split(/\n(?=\*\*(?:English|Spanish|Japanese)\*\*\n)/).slice(1)) {
    const lang = LANG[part.match(/^\*\*(\w+)/)[1]];
    const line = part.split('\n').find((l) => l.startsWith(`- *${label}:* `) || l.startsWith(`- **${label}:** `));
    if (line) out[lang] = line.replace(/^- \*+[^*]+:\*+ /, '');
  }
  if (Object.keys(out).length !== 3) throw new Error(`${sec} "${label}": expected 3 languages`);
  return out;
}

const edits = [
  { doc: 'legal-terms', key: 'cbd416217735', now: pick('1A', 'Now'), next: pick('1A', 'New') },
  { doc: 'legal-terms', key: '2c2a1c32d455', now: pick('1B', 'Now (heading)'), next: pick('1B', 'New (heading)') },
  { doc: 'legal-terms', key: '596dc876b63e', next: pick('1B', 'New (paragraph 1)') },
  { doc: 'legal-terms', key: '799baa4bf209', next: pick('1B', 'New (paragraph 2)') },
  { doc: 'legal-terms', key: '05021f3c058f', now: pick('1C', 'Now'), next: pick('1C', 'New') },
  { doc: 'legal-disclaimer', key: 'c80b2db74a39', now: pick('1D', 'Now'), next: pick('1D', 'New') },
];
const REMOVE = { doc: 'legal-terms', keys: ['d2e7108f0f82', 'fffff98373fa', '55c1991b0b83', '8873d0fa8dc0', '0d92e424c710'] };
// The surcharge section as read on 15 Dec, in order: proves the blocks being removed are the approved ones.
const SECTION = ['2c2a1c32d455', '596dc876b63e', ...REMOVE.keys, '799baa4bf209'];

// Pre-flight: lint and numeric gate.
const aborts = edits.flatMap((e) => ['en', 'es', 'ja'].flatMap((l) => lintText(e.next[l], l, { file: `${e.key}/${l}` }).aborts));
if (aborts.length) { console.error('content-lint ABORT', aborts); process.exit(1); }
for (const l of ['es', 'ja']) numericGate(Object.fromEntries(edits.map((e) => [e.key, e.next.en])), Object.fromEntries(edits.map((e) => [e.key, e.next[l]])), l);
console.log('content-lint: 0 aborts');

const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN, perspective: 'raw' });
const text = (b) => (b?.children ?? []).map((c) => c.text ?? '').join('');

/** New spans; phrases that were bold and still occur stay bold. */
function spans(block, value) {
  const bold = (block.children ?? []).filter((c) => c.marks?.includes('strong')).map((c) => c.text).filter((t) => value.includes(t));
  const pieces = [];
  let rest = value;
  for (const t of bold) {
    const i = rest.indexOf(t);
    if (i < 0) continue;
    if (i) pieces.push([rest.slice(0, i), []]);
    pieces.push([t, ['strong']]);
    rest = rest.slice(i + t.length);
  }
  if (rest) pieces.push([rest, []]);
  return pieces.map(([t, marks], i) => ({ _key: `${block._key}-p${i}`, _type: 'span', marks, text: t }));
}

const problems = [];
const before = {};
const after = {};
let changed = 0;
for (const id of ['legal-terms', 'legal-disclaimer']) {
  const doc = await client.getDocument(id);
  if (!doc) throw new Error(`${id} missing`);
  if (await client.getDocument(`drafts.${id}`)) problems.push(`drafts.${id} exists: publishing it later would undo this change`);
  before[id] = doc;
  after[id] = structuredClone(doc.body);
  for (const loc of after[id]) {
    const lang = loc._key;
    const isTerms = id === 'legal-terms';
    if (isTerms) {
      const keys = loc.value.map((b) => b._key);
      const at = keys.indexOf(SECTION[0]);
      const done = !keys.includes(REMOVE.keys[0]);
      if (!done && keys.slice(at, at + SECTION.length).join() !== SECTION.join()) problems.push(`${id} ${lang}: surcharge section is not in the approved shape`);
    }
    for (const e of edits.filter((x) => x.doc === id)) {
      const b = loc.value.find((x) => x._key === e.key);
      if (!b) { problems.push(`${id} ${lang} ${e.key}: missing`); continue; }
      const live = text(b);
      if (live === e.next[lang]) { console.log(`= ${id} ${lang} ${e.key}: already applied`); continue; }
      if (e.now && live !== e.now[lang]) { problems.push(`${id} ${lang} ${e.key}: live text differs from the locked "Now"`); continue; }
      b.children = spans(b, e.next[lang]);
      b.markDefs = [];
      changed++;
      console.log(`\n${id} · ${lang} · ${e.key}\n  - ${live}\n  + ${e.next[lang]}`);
      const strong = b.children.filter((c) => c.marks.length).map((c) => c.text);
      if (strong.length) console.log(`    (bold kept: ${strong.join(' / ')})`);
    }
    if (isTerms) {
      for (const k of REMOVE.keys) {
        const b = loc.value.find((x) => x._key === k);
        if (b) { changed++; console.log(`\n${id} · ${lang} · ${k} · REMOVE\n  - ${text(b)}`); }
      }
      loc.value = loc.value.filter((b) => !REMOVE.keys.includes(b._key));
    }
  }
}
if (problems.length) { console.error(`\nABORT:\n  ${problems.join('\n  ')}`); process.exit(1); }

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
console.log(`\n${changed} block changes; "Last updated" on both pages: ${before['legal-terms'].lastUpdated} → ${today}`);
if (!changed) { console.log('Nothing to do.'); process.exit(0); }
if (!APPLY) { console.log('DRY RUN — nothing written.'); process.exit(0); }

const rb = `migration/rollback/legal-price-promise.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
fs.writeFileSync(rb, JSON.stringify(before, null, 1));
console.log(`rollback written: ${rb}`);
let tx = client.transaction();
for (const id of Object.keys(before)) tx = tx.patch(client.patch(id).ifRevisionId(before[id]._rev).set({ body: after[id], lastUpdated: today }));
const r = await tx.commit({ autoGenerateArrayKeys: false });
console.log(`committed: ${r.results.length} documents`);
