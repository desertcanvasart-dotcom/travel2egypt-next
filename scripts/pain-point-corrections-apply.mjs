/**
 * Pain-point hub, Phase 1: corrections to five travel-tip articles.
 * Owner-locked copy: docs/pain-point-corrections-copy-2026-12-15.md (LOCKED 15 Dec 2026).
 * Decisions: docs/pain-point-hub-decisions-2026-12-14.md.
 *
 * Every change is read FROM the locked file, never typed here:
 *   - "*Now:*"  must equal the live text (else the page changed since approval → abort);
 *   - "**New:**" is what gets written (EN straight apostrophes → ’, canon III.6).
 * Pre-flight: LOCKED status, content-lint on every new string, numeric gate EN↔ES/JA per article.
 * The same change goes to the published doc and to its draft, if one exists, so a later
 * Publish cannot undo it. drafts.wp-page-60931 (stale solo-woman import) is deleted (owner, 14 Dec).
 * A rollback file with the full before-state of every touched document is written before any write.
 *
 * Usage (from the repo root):
 *   node scripts/pain-point-corrections-apply.mjs           # dry run: prints the diff, writes nothing
 *   node scripts/pain-point-corrections-apply.mjs --apply   # only after the owner approves the dry-run diff
 */
import 'dotenv/config';
import fs from 'node:fs';
import { createClient } from '@sanity/client';
import { lintText } from './content-lint/index.mjs';
import { figures } from './content-lint/numeric-gate.mjs';

const APPLY = process.argv.includes('--apply');
// --copy <file> picks another locked file in the same format (e.g. docs/pain-point-health-fix-copy-2026-12-15.md).
const ci = process.argv.indexOf('--copy');
const COPY = ci > -1 ? process.argv[ci + 1] : 'docs/pain-point-corrections-copy-2026-12-15.md';
// The stale-draft deletion belongs to the first locked file only.
const DELETE_DRAFTS = COPY === 'docs/pain-point-corrections-copy-2026-12-15.md' ? ['drafts.wp-page-60931'] : [];
const LANG = { English: 'en', Spanish: 'es', Japanese: 'ja' };

const locked = fs.readFileSync(COPY, 'utf8');
if (!/^\*\*Status: LOCKED/m.test(locked)) throw new Error(`${COPY} is not LOCKED — refusing`);

// ---------- 1. Parse the locked file ----------
const changes = [];
let docId = null;
let cur = null;
for (const line of locked.split('\n')) {
  let m;
  if ((m = line.match(/^## [A-Z]\. `([^`]+)` \(Sanity `([^`]+)`\)/))) { docId = m[2]; continue; }
  if (line.startsWith('## ')) { docId = null; continue; }
  if (!docId) continue;
  if ((m = line.match(/^\*\*(English|Spanish|Japanese)\*\* · (.+)$/))) {
    const lang = LANG[m[1]];
    const where = m[2];
    let w;
    if ((w = where.match(/Google summary \(`summary\.(\w+)`\)/))) cur = { docId, lang, kind: 'summary' };
    else if ((w = where.match(/New paragraph\*\*, inserted after block `(\w+)`/))) cur = { docId, lang, kind: 'insert', after: w[1] };
    else if ((w = where.match(/`body\.(\w+)` block `(\w+)`/))) cur = { docId, lang, kind: 'block', key: w[2] };
    else throw new Error(`unparsed location: ${line}`);
    changes.push(cur);
    continue;
  }
  if (cur && (m = line.match(/^- \*Now:\* (.*)$/))) cur.now = m[1];
  if (cur && (m = line.match(/^- \*\*New:\*\* (.*)$/))) cur.new = m[1];
}
for (const c of changes) {
  if (c.new === undefined) throw new Error(`no New text for ${JSON.stringify(c)}`);
  if (c.kind !== 'insert' && c.now === undefined) throw new Error(`no Now text for ${JSON.stringify(c)}`);
}
console.log(`locked file: ${changes.length} changes across ${new Set(changes.map((c) => c.docId)).size} documents`);

// EN apostrophes are written curly (canon III.6); comparison is apostrophe-normalised.
const norm = (s) => s.replace(/[’‘]/g, "'");
const toWrite = (s, lang) => (lang === 'en' ? s.replace(/(?<=\w)'(?=\w)|(?<=s)'(?=\s)/g, '’') : s);

// ---------- 2. Pre-flight: lint + numeric gate ----------
let aborts = [];
for (const c of changes) aborts.push(...lintText(c.new, c.lang, { file: `${c.docId}/${c.lang}` }).aborts);
if (aborts.length) { console.error('content-lint ABORT:', aborts); process.exit(1); }
console.log('content-lint: 0 aborts on the new strings (flags were in the file the owner approved)');

// Numeric gate per article: the distinct figures written in ES/JA must equal EN's.
// "twice" is a figure the shared gate does not read (EN "once or twice" = ES "una o dos" = JA "一、二度").
const enFigures = (s) => [...figures(s, 'en'), ...(/\btwice\b/i.test(s) ? [2] : [])];
// JA 両端 ("both ends") = EN "two ends". The "Created / Updated" stamp lines are metadata, not claims,
// and EN alone carries a "Created: May 2026" date, so stamps are left out of the gate.
const jaFigures = (s) => [...figures(s, 'ja'), ...(/一、二度|両端/.test(s) ? [2] : [])];
const isStamp = (s) => /^(Created: |Última actualización: |最終更新：)/.test(s);
let gateBad = [];
for (const id of new Set(changes.map((c) => c.docId))) {
  const set = (lang) => [...new Set(changes.filter((c) => c.docId === id && c.lang === lang && !isStamp(c.new)).flatMap((c) => (lang === 'en' ? enFigures(c.new) : lang === 'ja' ? jaFigures(c.new) : figures(c.new, lang))))].sort((a, b) => a - b).join(',');
  const en = set('en');
  for (const lang of ['es', 'ja']) {
    if (!changes.some((c) => c.docId === id && c.lang === lang)) continue; // language left as it is (owner decision)
    if (set(lang) !== en) gateBad.push(`${id} ${lang}: EN [${en}] ≠ ${lang.toUpperCase()} [${set(lang)}]`);
  }
}
if (gateBad.length) { console.error('numeric gate ABORT:\n  ' + gateBad.join('\n  ')); process.exit(1); }
console.log('numeric gate: every figure in ES/JA matches EN, per article');

// ---------- 3. Read live state ----------
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN, perspective: 'raw' });
const ids = [...new Set(changes.map((c) => c.docId))];
const docs = {};
for (const id of [...ids, ...ids.map((i) => `drafts.${i}`)]) docs[id] = await client.getDocument(id);
for (const id of ids) if (!docs[id]) throw new Error(`published doc ${id} missing`);

const loc = (arr, lang) => (arr || []).find((x) => x._key === lang)?.value;
const text = (b) => (b?.children || []).map((k) => k.text || '').join('');

// ---------- 4. Build patches + diff ----------
const patches = {}; // id -> { set: {}, inserts: [] }
const problems = [];
let nChanges = 0;
for (const targetBase of ids) {
  for (const id of [targetBase, `drafts.${targetBase}`]) {
    const d = docs[id];
    if (!d) continue;
    if (DELETE_DRAFTS.includes(id)) continue;
    const p = (patches[id] = { set: {}, inserts: [] });
    for (const c of changes.filter((x) => x.docId === targetBase)) {
      const newText = toWrite(c.new, c.lang);
      if (c.kind === 'summary') {
        const live = loc(d.summary, c.lang);
        if (norm(live ?? '') === norm(newText)) { console.log(`= ${id} summary.${c.lang}: already applied`); continue; }
        if (norm(live ?? '') !== norm(c.now)) { problems.push(`${id} summary.${c.lang}: live text differs from the locked "Now"`); continue; }
        p.set[`summary[_key=="${c.lang}"].value`] = newText;
        console.log(`\n${id} · summary.${c.lang}\n  - ${live}\n  + ${newText}`);
      } else if (c.kind === 'block') {
        const blk = (loc(d.body, c.lang) || []).find((b) => b._key === c.key);
        if (!blk) { problems.push(`${id} body.${c.lang} ${c.key}: block missing`); continue; }
        const live = text(blk);
        if (norm(live) === norm(newText)) { console.log(`= ${id} body.${c.lang} ${c.key}: already applied`); continue; }
        if (norm(live) !== norm(c.now)) { problems.push(`${id} body.${c.lang} ${c.key}: live text differs from the locked "Now"`); continue; }
        const spanKey = blk.children?.[0]?._key ?? `${c.key}-s0`;
        // A "▸ " lead-in followed by a bold heading span keeps that shape (JA etiquette sub-heads).
        const k0 = blk.children?.[0], k1 = blk.children?.[1];
        const subhead = blk.children?.length === 2 && k0.text === '▸ ' && newText.startsWith('▸ ') && (k1.marks || []).length;
        p.set[`body[_key=="${c.lang}"].value[_key=="${c.key}"].children`] = subhead
          ? [{ ...k0 }, { ...k1, text: newText.slice(2) }]
          : [{ _key: spanKey, _type: 'span', marks: [], text: newText }];
        p.set[`body[_key=="${c.lang}"].value[_key=="${c.key}"].markDefs`] = [];
        console.log(`\n${id} · body.${c.lang} ${c.key}${(blk.children?.length ?? 0) > 1 ? ` (was ${blk.children.length} spans; bold inside this paragraph is replaced unless it is a ▸ sub-head)` : ''}\n  - ${live}\n  + ${newText}`);
      } else {
        const body = loc(d.body, c.lang) || [];
        const anchor = body.find((b) => b._key === c.after);
        if (!anchor) { problems.push(`${id} body.${c.lang}: anchor ${c.after} missing`); continue; }
        const newKey = `pp1215-${c.after}`;
        if (body.some((b) => b._key === newKey)) {
          if (norm(text(body.find((b) => b._key === newKey))) === norm(newText)) { console.log(`= ${id} body.${c.lang} ${newKey}: already inserted`); continue; }
          problems.push(`${id} body.${c.lang} ${newKey}: exists with different text`); continue;
        }
        p.inserts.push({ at: `body[_key=="${c.lang}"].value[_key=="${c.after}"]`, block: { _key: newKey, _type: 'block', style: anchor.style || 'normal', markDefs: [], children: [{ _key: `${newKey}-s0`, _type: 'span', marks: [], text: newText }] } });
        console.log(`\n${id} · body.${c.lang} NEW paragraph after ${c.after}\n  + ${newText}`);
      }
      nChanges++;
    }
  }
}
for (const id of DELETE_DRAFTS) {
  if (docs[id]) console.log(`\n${id} · DELETE draft (stale import, "${loc(docs[id].title, 'en') ?? docs[id].title}"); the published article is untouched`);
  else console.log(`= ${id}: already gone`);
}

if (problems.length) { console.error('\nABORT — the live text no longer matches what the owner approved:\n  ' + problems.join('\n  ')); process.exit(1); }

const toDelete = DELETE_DRAFTS.filter((id) => docs[id]);
const touched = Object.entries(patches).filter(([, p]) => Object.keys(p.set).length || p.inserts.length).map(([id]) => id);
console.log(`\n${nChanges} field changes in ${touched.length} documents (${touched.join(', ')}); ${toDelete.length} draft(s) to delete`);

if (!APPLY) { console.log('DRY RUN — nothing written. Re-run with --apply after the owner approves this diff.'); process.exit(0); }

// ---------- 5. Rollback first (Gate D), then one transaction ----------
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const rb = `migration/rollback/${COPY.split('/').pop().replace(/-copy-.*$/, '')}.before.${ts}.json`;
fs.writeFileSync(rb, JSON.stringify(Object.fromEntries([...touched, ...toDelete].map((id) => [id, docs[id]])), null, 1));
console.log(`rollback written: ${rb}`);

let tx = client.transaction();
for (const id of touched) {
  let patch = client.patch(id).ifRevisionId(docs[id]._rev);
  if (Object.keys(patches[id].set).length) patch = patch.set(patches[id].set);
  if (Object.keys(patches[id].set).length) tx = tx.patch(patch);
  // Sanity keeps one insert per patch object, so each insert is its own patch.
  for (const ins of patches[id].inserts) tx = tx.patch(client.patch(id).insert('after', ins.at, [ins.block]));
}
for (const id of toDelete) tx = tx.delete(id);
const r = await tx.commit({ autoGenerateArrayKeys: false });
console.log(`committed: ${r.results.length} operations`);
