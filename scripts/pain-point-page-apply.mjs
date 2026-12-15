/**
 * Pain-point hub: creates one pain-point page (travelTip) and its category.
 * Locked copy, read and never retyped (canon Gate A):
 *   docs/pain-point-category-copy-2026-12-15.md          category name, anchor, intro
 *   docs/pain-point-page-goes-wrong-copy-2026-12-15.md   the page
 *
 * Creates travelTipCategory-what-goes-wrong and the page, and adds the category to the end of
 * the Travel Tips landing (travelTipsArchive.departments), all in one transaction. Existing
 * documents are never overwritten: if the page or category exists, the script stops.
 *
 *   node scripts/pain-point-page-apply.mjs           # dry run: prints everything, writes nothing
 *   node scripts/pain-point-page-apply.mjs --apply   # only after the owner approves the dry run
 */
import 'dotenv/config';
import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@sanity/client';
import { lintText } from './content-lint/index.mjs';
import { figures } from './content-lint/numeric-gate.mjs';

const APPLY = process.argv.includes('--apply');
const PAGE_COPY = 'docs/pain-point-page-goes-wrong-copy-2026-12-15.md';
const CAT_COPY = 'docs/pain-point-category-copy-2026-12-15.md';
const PAGE_ID = 'travelTip.when-something-goes-wrong-in-egypt';
const CAT_ID = 'travelTipCategory-what-goes-wrong';
const ARCHIVE_ID = 'travelTipsArchive';
const LANGS = { en: 'English', es: 'Spanish', ja: 'Japanese' };
// In-copy link targets → how they are stored.
const TIP_REF = { 'health-and-safety': 'wp-page-60908', 'travel-insurance': 'wp-page-60935' };
const PROMISES = ['escalation_contact'];

const fail = (msg) => { console.error(`STOP: ${msg}`); process.exit(1); };

// ---------- 1. Read the copy ----------
const read = (file) => {
  const md = fs.readFileSync(file, 'utf8');
  if (!/^\*\*Status: LOCKED/m.test(md)) {
    if (APPLY) fail(`${file} is not LOCKED`);
    console.log(`note: ${file} is still a DRAFT (allowed in a dry run only)`);
  }
  return md;
};
const section = (md, name) => {
  const s = md.split(`\n## ${name}\n`)[1];
  if (!s) fail(`no "${name}" section`);
  return s.split(/\n---\n|\n## /)[0];
};
const rows = (s) => [...s.matchAll(/^- \*\*([\w ]+):\*\* (.+)$/gm)].map((m) => ({ kind: m[1], text: m[2].trim() }));
// EN apostrophes are written curly (canon III.6).
const toWrite = (t, lang) => (lang === 'en' ? t.replace(/(?<=\w)'(?=\w)|(?<=s)'(?=\s)/g, '’') : t);

const pageMd = read(PAGE_COPY);
const catMd = read(CAT_COPY);
const page = {}, cat = {};
for (const [l, name] of Object.entries(LANGS)) {
  const all = rows(section(pageMd, name));
  const one = (k, list = all) => {
    const hit = list.filter((r) => r.kind === k);
    if (hit.length !== 1) fail(`${name}: expected one "${k}", found ${hit.length}`);
    return hit[0].text;
  };
  const META = ['Title', 'Address', 'Summary', 'Google description'];
  const prefix = l === 'en' ? '/travel-tips/' : `/${l}/travel-tips/`;
  const address = one('Address').replace(/`/g, '');
  if (!address.startsWith(prefix)) fail(`${name}: address ${address} does not start with ${prefix}`);
  page[l] = {
    title: one('Title'), slug: address.slice(prefix.length), summary: one('Summary'),
    description: one('Google description'), body: all.filter((r) => !META.includes(r.kind)),
  };
  const c = rows(section(catMd, name));
  cat[l] = { name: one('Name', c), slug: one('Anchor', c), intro: one('Intro', c) };
  for (const s of [page[l].slug, cat[l].slug]) if (!/^[a-z0-9-]+$/.test(s)) fail(`${name}: bad address "${s}"`);
}

// ---------- 2. Pre-flight ----------
const shape = (l) => page[l].body.map((r) => r.kind).join();
for (const l of ['es', 'ja']) if (shape(l) !== shape('en')) fail(`${LANGS[l]} has a different structure from English`);
const strings = (l) => [page[l].title, page[l].summary, page[l].description, ...page[l].body.map((r) => r.text), cat[l].name, cat[l].intro];
for (const l of Object.keys(LANGS)) {
  const aborts = strings(l).flatMap((t) => lintText(t, l, { file: l }).aborts);
  if (aborts.length) fail(`content-lint ${l}: ${JSON.stringify(aborts)}`);
}
const figs = (t, l) => [...new Set(figures(t, l))].sort((a, b) => a - b).join();
strings('en').forEach((t, i) => {
  for (const l of ['es', 'ja']) if (figs(t, 'en') !== figs(strings(l)[i], l)) fail(`figures differ, ${l}: ${strings(l)[i]}`);
});
console.log('copy checks passed: same structure, 0 lint aborts, every figure matches English');

// ---------- 3. Build ----------
function block(row, i, l) {
  const key = `gw-${String(i).padStart(2, '0')}`;
  if (row.kind === 'block') {
    if (!row.text.includes('`escalation_contact`')) fail(`unknown block: ${row.text}`);
    return { _key: key, _type: 'commitments', keys: PROMISES };
  }
  const style = { h2: 'h2', h3: 'h3', lead: 'normal', p: 'normal', stamp: 'normal', bullet: 'normal' }[row.kind];
  if (!style) fail(`unknown row type "${row.kind}"`);
  const markDefs = [], children = [];
  const span = (text, marks = []) => text && children.push({ _key: `${key}-s${children.length}`, _type: 'span', marks, text });
  let last = 0;
  const text = toWrite(row.text, l);
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    span(text.slice(last, m.index));
    const mk = `${key}-l${markDefs.length}`;
    const terms = l === 'en' ? '/terms' : `/${l}/terms`;
    if (TIP_REF[m[2]]) markDefs.push({ _key: mk, _type: 'internalLink', reference: { _type: 'reference', _ref: TIP_REF[m[2]] } });
    else if (m[2] === terms) markDefs.push({ _key: mk, _type: 'externalLink', href: terms });
    else fail(`unknown link target ${m[2]}`);
    span(m[1], [mk]);
    last = m.index + m[0].length;
  }
  span(text.slice(last));
  return { _key: key, _type: 'block', style, ...(row.kind === 'bullet' ? { listItem: 'bullet', level: 1 } : {}), markDefs, children };
}
const ls = Object.keys(LANGS);
const loc = (fn) => ls.map((l) => ({ _key: l, _type: 'object', value: fn(l) }));
const slug = (fn) => loc((l) => ({ _type: 'slug', current: fn(l) }));
const catDoc = {
  _id: CAT_ID, _type: 'travelTipCategory', name: loc((l) => cat[l].name), slug: slug((l) => cat[l].slug),
  description: loc((l) => cat[l].intro), orderRank: 70,
};
const pageDoc = {
  _id: PAGE_ID, _type: 'travelTip', title: loc((l) => toWrite(page[l].title, l)), slug: slug((l) => page[l].slug),
  category: { _type: 'reference', _ref: CAT_ID }, summary: loc((l) => toWrite(page[l].summary, l)),
  body: loc((l) => page[l].body.map((r, i) => block(r, i, l))),
  seo: { _type: 'seo', metaDescription: loc((l) => toWrite(page[l].description, l)) },
};
const dept = {
  _key: 'd7', _type: 'department', category: { _type: 'reference', _ref: CAT_ID }, intro: loc((l) => cat[l].intro),
};

// ---------- 4. Live state ----------
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN, perspective: 'raw' });
const archive = await client.getDocument(ARCHIVE_ID);
if (!archive) fail('Travel Tips landing document missing');
if (await client.getDocument(`drafts.${ARCHIVE_ID}`)) fail('the Travel Tips landing has an unpublished draft; a later Publish would undo this change');
const existing = await client.fetch('*[_id in $ids]._id', { ids: [PAGE_ID, CAT_ID, `drafts.${PAGE_ID}`, `drafts.${CAT_ID}`] });
if (existing.length) fail(`already exists: ${existing.join(', ')}`);
if (archive.departments.some((d) => d._key === dept._key || d.category?._ref === CAT_ID)) fail('the landing already has this section');
const clash = await client.fetch('*[_type == "travelTip" && count(slug[value.current in $s]) > 0]._id', { s: ls.map((l) => page[l].slug) });
if (clash.length) fail(`address already used by ${clash.join(', ')}`);
const targets = await client.fetch('count(*[_id in $ids])', { ids: Object.values(TIP_REF) });
if (targets !== Object.keys(TIP_REF).length) fail('a linked guide is missing');
console.log('live checks passed: page, category and addresses are free; linked guides exist');

// ---------- 5. Show ----------
const show = (b) => (b._type === 'commitments' ? `[promise block: ${b.keys.join(', ')}]`
  : `${{ h2: '## ', h3: '### ' }[b.style] ?? (b.listItem ? '• ' : '')}${b.children.map((c) => {
    const d = b.markDefs.find((x) => x._key === c.marks[0]);
    return d ? `${c.text} <${d.href ?? d.reference._ref}>` : c.text;
  }).join('')}`);
for (const l of ls) {
  const v = (f) => f.find((x) => x._key === l).value;
  console.log(`\n===== ${LANGS[l].toUpperCase()} =====`);
  console.log(`CATEGORY  ${v(catDoc.name)}  (#category-${v(catDoc.slug).current})\nINTRO     ${v(dept.intro)}`);
  console.log(`ADDRESS   ${l === 'en' ? '' : `/${l}`}/travel-tips/${v(pageDoc.slug).current}\nTITLE     ${v(pageDoc.title)}\nSUMMARY   ${v(pageDoc.summary)}\nGOOGLE    ${v(pageDoc.seo.metaDescription)}\n`);
  for (const b of v(pageDoc.body)) console.log(show(b));
}
console.log(`\nWould create 2 documents (${CAT_ID}, ${PAGE_ID}) and add 1 section after the ${archive.departments.length} on the Travel Tips landing. No photo is set.`);

if (!APPLY) { console.log('\nDRY RUN: nothing written.'); process.exit(0); }

// ---------- 6. Rollback file, then write ----------
const file = `migration/rollback/pain-point-page-goes-wrong.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
fs.writeFileSync(file, JSON.stringify({ created: [CAT_ID, PAGE_ID], before: { [ARCHIVE_ID]: archive }, undo: `remove departments d7 from ${ARCHIVE_ID}, then delete ${PAGE_ID}, then ${CAT_ID}` }, null, 2));
console.log(`rollback: ${file}`);
await client.transaction().create(catDoc).create(pageDoc)
  .patch(ARCHIVE_ID, (p) => p.ifRevisionId(archive._rev).insert('after', 'departments[-1]', [dept]))
  .commit();
const after = await client.getDocument(PAGE_ID);
const landing = await client.getDocument(ARCHIVE_ID);
if (!isDeepStrictEqual(after.body, pageDoc.body) || landing.departments.at(-1).category._ref !== CAT_ID) fail('written, but the read-back differs; check Sanity');
console.log('APPLIED and read back: page, category and landing section are stored as approved.');
