/**
 * Pain-point hub, page 2: creates the "Choosing a guide or tour operator" page (travelTip) in the
 * existing "What goes wrong" section. The Travel Tips landing lists it from its category, so no
 * other document changes. Locked copy, read and never retyped (canon Gate A):
 *   docs/pain-point-page-choosing-guide-copy-2026-12-15.md
 * An existing page is never overwritten: if it exists, the script stops.
 *
 *   node scripts/pain-point-page-choosing-guide-apply.mjs           # dry run: writes nothing
 *   node scripts/pain-point-page-choosing-guide-apply.mjs --apply   # only after the owner approves the dry run
 */
import 'dotenv/config';
import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@sanity/client';
import { lintText } from './content-lint/index.mjs';
import { figures } from './content-lint/numeric-gate.mjs';

const APPLY = process.argv.includes('--apply');
const PAGE_COPY = 'docs/pain-point-page-choosing-guide-copy-2026-12-15.md';
const PAGE_ID = 'travelTip.choosing-a-guide-or-tour-operator-in-egypt';
const CAT_ID = 'travelTipCategory-what-goes-wrong';
const LANGS = { en: 'English', es: 'Spanish', ja: 'Japanese' };
// In-copy link targets → how they are stored.
const TIP_REF = { 'touts-in-egypt': 'wp-page-60950', 'when-something-goes-wrong-in-egypt': 'travelTip.when-something-goes-wrong-in-egypt' };
const DIRECTORY = 'https://www.etaa-egypt.org/SitePages/CompaniesEn.aspx';
const PROMISES = ['shopping_stops', 'escalation_contact'];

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
const page = {};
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
  if (!/^[a-z0-9-]+$/.test(page[l].slug)) fail(`${name}: bad address "${page[l].slug}"`);
}

// ---------- 2. Pre-flight ----------
const shape = (l) => page[l].body.map((r) => r.kind).join();
for (const l of ['es', 'ja']) if (shape(l) !== shape('en')) fail(`${LANGS[l]} has a different structure from English`);
const strings = (l) => [page[l].title, page[l].summary, page[l].description, ...page[l].body.map((r) => r.text)];
for (const l of Object.keys(LANGS)) {
  const aborts = strings(l).flatMap((t) => lintText(t, l, { file: l }).aborts);
  if (aborts.length) fail(`content-lint ${l}: ${JSON.stringify(aborts)}`);
}
// "pide los dos" is "ask for both", not the figure 2 (EN has no figure there).
const figs = (t, l) => [...new Set(figures(l === 'es' ? t.replace('pide los dos', '') : t, l))].sort((a, b) => a - b).join();
strings('en').forEach((t, i) => {
  for (const l of ['es', 'ja']) if (figs(t, 'en') !== figs(strings(l)[i], l)) fail(`figures differ, ${l}: ${strings(l)[i]}`);
});
console.log('copy checks passed: same structure, 0 lint aborts, every figure matches English');

// ---------- 3. Build ----------
function block(row, i, l) {
  const key = `cg-${String(i).padStart(2, '0')}`;
  if (row.kind === 'block') {
    const promise = row.text.match(/\(`(\w+)`\)$/)?.[1];
    if (!PROMISES.includes(promise)) fail(`unknown block: ${row.text}`);
    return { _key: key, _type: 'commitments', keys: [promise] };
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
    if (TIP_REF[m[2]]) markDefs.push({ _key: mk, _type: 'internalLink', reference: { _type: 'reference', _ref: TIP_REF[m[2]] } });
    else if (m[2] === DIRECTORY) markDefs.push({ _key: mk, _type: 'externalLink', href: DIRECTORY, newTab: true });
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
const pageDoc = {
  _id: PAGE_ID, _type: 'travelTip', title: loc((l) => toWrite(page[l].title, l)), slug: slug((l) => page[l].slug),
  category: { _type: 'reference', _ref: CAT_ID }, summary: loc((l) => toWrite(page[l].summary, l)),
  body: loc((l) => page[l].body.map((r, i) => block(r, i, l))),
  seo: { _type: 'seo', metaDescription: loc((l) => toWrite(page[l].description, l)) },
};

// ---------- 4. Live state ----------
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN, perspective: 'raw' });
const existing = await client.fetch('*[_id in $ids]._id', { ids: [PAGE_ID, `drafts.${PAGE_ID}`] });
if (existing.length) fail(`already exists: ${existing.join(', ')}`);
if (!(await client.getDocument(CAT_ID))) fail('the "What goes wrong" section is missing');
const clash = await client.fetch('*[_type == "travelTip" && count(slug[value.current in $s]) > 0]._id', { s: ls.map((l) => page[l].slug) });
if (clash.length) fail(`address already used by ${clash.join(', ')}`);
const targets = await client.fetch('count(*[_id in $ids])', { ids: Object.values(TIP_REF) });
if (targets !== Object.keys(TIP_REF).length) fail('a linked guide is missing');
console.log('live checks passed: page and addresses are free; section and linked guides exist');

// ---------- 5. Show ----------
const show = (b) => (b._type === 'commitments' ? `[promise block: ${b.keys.join(', ')}]`
  : `${{ h2: '## ', h3: '### ' }[b.style] ?? (b.listItem ? '• ' : '')}${b.children.map((c) => {
    const d = b.markDefs.find((x) => x._key === c.marks[0]);
    return d ? `${c.text} <${d.href ?? d.reference._ref}>` : c.text;
  }).join('')}`);
for (const l of ls) {
  const v = (f) => f.find((x) => x._key === l).value;
  console.log(`\n===== ${LANGS[l].toUpperCase()} =====`);
  console.log(`ADDRESS   ${l === 'en' ? '' : `/${l}`}/travel-tips/${v(pageDoc.slug).current}\nTITLE     ${v(pageDoc.title)}\nSUMMARY   ${v(pageDoc.summary)}\nGOOGLE    ${v(pageDoc.seo.metaDescription)}\n`);
  for (const b of v(pageDoc.body)) console.log(show(b));
}
console.log(`
Would create 1 document (${PAGE_ID}) in the section ${CAT_ID}. No photo is set.`);

if (!APPLY) { console.log('\nDRY RUN: nothing written.'); process.exit(0); }

// ---------- 6. Rollback file, then write ----------
const file = `migration/rollback/pain-point-page-choosing-guide.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
fs.writeFileSync(file, JSON.stringify({ created: [PAGE_ID], before: {}, undo: `delete ${PAGE_ID}` }, null, 2));
console.log(`rollback: ${file}`);
await client.create(pageDoc);
const after = await client.getDocument(PAGE_ID);
for (const k of ['title', 'slug', 'category', 'summary', 'body', 'seo']) {
  if (!isDeepStrictEqual(after[k], pageDoc[k])) fail(`written, but "${k}" reads back differently; check Sanity`);
}
console.log('APPLIED and read back: the page is stored as approved.');
