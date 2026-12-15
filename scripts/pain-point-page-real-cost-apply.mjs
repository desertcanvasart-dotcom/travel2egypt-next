/**
 * Pain-point hub, page 3: creates the "What a trip to Egypt really costs" page (travelTip) in the
 * existing "What goes wrong" section. The Travel Tips landing lists it from its category, so no
 * other document changes. Locked copy, read and never retyped (canon Gate A):
 *   docs/pain-point-page-real-cost-copy-2026-12-15.md
 * An existing page is never overwritten: if it exists, the script stops.
 *
 *   node scripts/pain-point-page-real-cost-apply.mjs           # dry run: writes nothing
 *   node scripts/pain-point-page-real-cost-apply.mjs --apply   # only after the owner approves the dry run
 */
import 'dotenv/config';
import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@sanity/client';
import { lintText } from './content-lint/index.mjs';
import { figures } from './content-lint/numeric-gate.mjs';

const APPLY = process.argv.includes('--apply');
const PAGE_COPY = 'docs/pain-point-page-real-cost-copy-2026-12-15.md';
const PAGE_ID = 'travelTip.what-a-trip-to-egypt-really-costs';
const CAT_ID = 'travelTipCategory-what-goes-wrong';
const LANGS = { en: 'English', es: 'Spanish', ja: 'Japanese' };
// In-copy link targets → how they are stored.
const REFS = { 'tipping-in-egypt': 'wp-page-60933', 'attractions-entrance-fees': 'wp-page-72256', 'cairo-and-nile-cruise-tour': 'wp-page-89895' };
const PROMISES = ['price_promise'];
// Live price tables: the copy names the trip and the group sizes; the prices come from the trip.
const PRICE_TABLES = {
  'Live price table → Giza Pyramids & Grand Egyptian Museum: 1, 2, 4 and 8 people': { tour: 'wp-page-239597', adults: [1, 2, 4, 8] },
  'Live price table → 8-Day Cairo and Nile Cruise Tour: 2, 4, 6 and 8 people': { tour: 'wp-page-89895', adults: [2, 4, 6, 8] },
};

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
// The gate reads "octubre a abril" and 10月から4月 as figures but not the English month names.
const months = { en: 'From October to April', es: 'De octubre a abril', ja: '10月から4月' };
const figs = (t, l) => [...new Set(figures(t.replace(months[l], ''), l))].sort((a, b) => a - b).join();
strings('en').forEach((t, i) => {
  for (const l of ['es', 'ja']) if (figs(t, 'en') !== figs(strings(l)[i], l)) fail(`figures differ, ${l}: ${strings(l)[i]}`);
});
console.log('copy checks passed: same structure, 0 lint aborts, every figure matches English');

// ---------- 3. Build ----------
function block(row, i, l) {
  const key = `rc-${String(i).padStart(2, '0')}`;
  if (row.kind === 'block') {
    const table = PRICE_TABLES[row.text];
    if (table) return { _key: key, _type: 'tourPriceTable', tour: { _type: 'reference', _ref: table.tour }, adults: table.adults };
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
  for (const m of text.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)/g)) {
    span(text.slice(last, m.index));
    if (m[1]) span(m[1], ['strong']);
    else {
      if (!REFS[m[3]]) fail(`unknown link target ${m[3]}`);
      const mk = `${key}-l${markDefs.length}`;
      markDefs.push({ _key: mk, _type: 'internalLink', reference: { _type: 'reference', _ref: REFS[m[3]] } });
      span(m[2], [mk]);
    }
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
const needed = [...new Set([...Object.values(REFS), ...Object.values(PRICE_TABLES).map((t) => t.tour)])];
if ((await client.fetch('count(*[_id in $ids && hidden != true])', { ids: needed })) !== needed.length) fail('a linked guide or trip is missing');
console.log('live checks passed: page and addresses are free; section and linked guides exist');

// ---------- 5. Show ----------
const show = (b) => (b._type === 'commitments' ? `[promise block: ${b.keys.join(', ')}]`
  : b._type === 'tourPriceTable' ? `[price table: ${b.tour._ref}, ${b.adults.join('/')} adults]`
  : `${{ h2: '## ', h3: '### ' }[b.style] ?? (b.listItem ? '• ' : '')}${b.children.map((c) => {
    const d = b.markDefs.find((x) => x._key === c.marks[0]);
    return d ? `${c.text} <${d.reference._ref}>` : c.marks.includes('strong') ? `**${c.text}**` : c.text;
  }).join('')}`);
for (const l of ls) {
  const v = (f) => f.find((x) => x._key === l).value;
  console.log(`\n===== ${LANGS[l].toUpperCase()} =====`);
  console.log(`ADDRESS   ${l === 'en' ? '' : `/${l}`}/travel-tips/${v(pageDoc.slug).current}\nTITLE     ${v(pageDoc.title)}\nSUMMARY   ${v(pageDoc.summary)}\nGOOGLE    ${v(pageDoc.seo.metaDescription)}\n`);
  for (const b of v(pageDoc.body)) console.log(show(b));
}
console.log(`
Would create 1 document (${PAGE_ID}) in the section ${CAT_ID}. No photo is set.`);

if (process.env.PAGE_JSON) fs.writeFileSync(process.env.PAGE_JSON, JSON.stringify(pageDoc)); // for a local preview
if (!APPLY) { console.log('\nDRY RUN: nothing written.'); process.exit(0); }

// ---------- 6. Rollback file, then write ----------
const file = `migration/rollback/pain-point-page-real-cost.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
fs.writeFileSync(file, JSON.stringify({ created: [PAGE_ID], before: {}, undo: `delete ${PAGE_ID}` }, null, 2));
console.log(`rollback: ${file}`);
await client.create(pageDoc);
const after = await client.getDocument(PAGE_ID);
for (const k of ['title', 'slug', 'category', 'summary', 'body', 'seo']) {
  if (!isDeepStrictEqual(after[k], pageDoc[k])) fail(`written, but "${k}" reads back differently; check Sanity`);
}
console.log('APPLIED and read back: the page is stored as approved.');
