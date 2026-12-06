/**
 * Lake Nasser by Small Boat (owner, 6 Dec 2026: "Use the new URLs, publish NOW"). Run AFTER
 * create-… and import-lake-nasser-small-boat-2026-12-06.mjs. Same mechanics as retire-cruise-2026-11-23.mjs:
 *  - the birdwatching safari → 3 Nights and the 4-day fishing trip → 4 Nights are hidden (superseded-duplicate);
 *    the two already-hidden pages (2-day retreat, 3-day fishing) get their supersededBy moved to the new keepers;
 *  - every reference to a retired page is swapped to its keeper (removed where the keeper is already listed);
 *  - hard-coded links to any old URL (including the 3-night page's own old slugs) are rewritten;
 *  - related tours: the two pages list each other and the two Lake Nasser cruises; the cruises list both pages.
 *   node --env-file=<.env> scripts/itinerary-format/retire-lake-nasser-small-boat-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';
import { OLD_SLUGS, OLD_PATHS } from './retire-lake-nasser-small-boat-2026-12-06.paths.mjs';

const apply = process.argv.includes('--apply');
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const KEEP = { 3: 'tour.lake-nasser-boat-safari-abu-simbel-to-aswan', 4: 'tour.lake-nasser-by-small-boat-4-nights' };
const CRUISES = ['wp-page-90425', 'wp-page-90443'];
const RETIRE = Object.entries(OLD_SLUGS).filter(([id]) => !Object.values(KEEP).includes(id)).map(([id, [n]]) => [id, KEEP[n]]);
const OLDS = RETIRE.map(([id]) => id);

for (const id of [...Object.values(KEEP), ...CRUISES]) {
  const d = await client.getDocument(id);
  if (!apply && !d && id === KEEP[4]) { console.log(`(dry run: ${id} not created yet)`); continue; }
  if (!d || d.hidden) throw new Error(`${id} missing or hidden`);
  if (apply && Object.values(KEEP).includes(id) && !(d.itineraryIntro ?? []).length) throw new Error(`${id}: import first`);
}
for (const id of OLDS) if (await client.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists — handle it first`);

const refPaths = (o, id, p = '') => {
  const out = [];
  if (Array.isArray(o)) o.forEach((x, i) => out.push(...refPaths(x, id, `${p}[${x?._key ? `_key=="${x._key}"` : i}]`)));
  else if (o && typeof o === 'object') { if (o._ref === id) out.push(p); for (const [k, v] of Object.entries(o)) if (k !== '_ref') out.push(...refPaths(v, id, p ? `${p}.${k}` : k)); }
  return out;
};
const getAt = (d, path) => path.split(/\.(?![^[]*\])/).reduce((o, seg) => {
  const m = seg.match(/^([^[]+)((?:\[[^\]]+\])*)$/);
  let v = o?.[m[1]];
  for (const [, k] of m[2].matchAll(/\[_key=="([^"]+)"\]/g)) v = v?.find((x) => x._key === k);
  return v;
}, d);

// 1. references
const plan = [];
for (const [OLD, NEW0] of RETIRE) {
  const referrers = (await client.fetch('*[references($id)]', { id: OLD })).filter((d) => !OLDS.includes(d._id) && !OLDS.includes(d._id.replace(/^drafts\./, '')));
  for (const d of referrers) for (const path of refPaths(d, OLD)) {
    // A landing page for one length lists the programme of that length: 4 days = the 3-night page.
    const NEW = d._id === 'tourLanding.4-days-egypt-tours' ? KEEP[3] : NEW0;
    if (/^migration\./.test(path)) continue;
    const li = path.match(/^(.*)\[_key=="([^"]+)"\]$/);
    const parent = li ? getAt(d, li[1]) : null;
    const dup = d._id === NEW || (Array.isArray(parent) && parent.some((x) => x?._ref === NEW)) || plan.some((p) => p.id === d._id && p.parentPath === li?.[1] && p.to === NEW && p.action === 'swap');
    plan.push({ id: d._id, type: d._type, path, parentPath: li?.[1], old: OLD, to: NEW, action: dup ? 'remove' : 'swap' });
  }
}
// 2. hard-coded links
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(`(${Object.keys(OLD_PATHS).sort((a, b) => b.length - a.length).map(esc).join('|')})/?(?=$|[#?"\\s])`);
const hrefPlan = [], listed = [];
const scan = (o, p, doc) => {
  if (Array.isArray(o)) o.forEach((x, i) => scan(x, `${p}[${x?._key ? `_key=="${x._key}"` : i}]`, doc));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) scan(v, p ? `${p}.${k}` : k, doc);
  else if (typeof o === 'string' && RE.test(o)) {
    const prov = /wpUrl|_pendingInternalRef|^migration\.|^slug/.test(p);
    const own = OLDS.includes(doc._id.replace(/^drafts\./, ''));
    if (/\.href$/.test(p) && !prov && !doc._id.startsWith('drafts.') && !own) {
      const m = o.match(RE);
      hrefPlan.push({ id: doc._id, path: p, from: o, to: o.replace(m[1], OLD_PATHS[m[1]]) });
    } else if (!own && !prov) listed.push(`${doc._id} ${p}: ${o.slice(0, 120)}`);
  }
};
let start = '';
for (;;) {
  const page = await client.fetch('*[_id > $start] | order(_id) [0...400]', { start });
  if (!page.length) break;
  for (const d of page) scan(d, '', d);
  start = page[page.length - 1]._id;
}
// 3. related tours
const rel = (ids) => ids.map((id) => ({ _key: `rel-${id.replace(/[^a-z0-9]/gi, '').slice(-20)}`, _type: 'reference', _ref: id }));
const RELATED = { [KEEP[3]]: [KEEP[4], ...CRUISES], [KEEP[4]]: [KEEP[3], ...CRUISES] };
const cruiseAdd = {};
for (const c of CRUISES) {
  const d = await client.getDocument(c);
  const after = (d.relatedTours ?? []).map((r) => { const s = plan.find((p) => p.id === c && p.old === r._ref); return s ? (s.action === 'swap' ? s.to : null) : r._ref; }).filter(Boolean);
  cruiseAdd[c] = Object.values(KEEP).filter((k) => !after.includes(k));
}

for (const [o, n] of RETIRE) console.log(`RETIRE ${o} → ${n}`);
console.log(`references: ${plan.length} (${plan.filter((p) => p.action === 'swap').length} swap, ${plan.filter((p) => p.action !== 'swap').length} remove)`);
for (const p of plan) console.log(`  ${p.id} ${p.path}: ${p.old} → ${p.action === 'swap' ? p.to : 'removed'}`);
console.log(`href links (${hrefPlan.length}):`); for (const h of hrefPlan) console.log(`  ${h.id} ${h.path}\n    ${h.from} → ${h.to}`);
console.log(`other hits, not changed (${listed.length}):`); for (const x of listed.slice(0, 30)) console.log(`  ${x}`);
console.log('related set:', JSON.stringify(RELATED), 'cruises add:', JSON.stringify(cruiseAdd));

if (apply) {
  const ids = [...new Set([...OLDS, ...Object.values(KEEP), ...CRUISES, ...plan.map((p) => p.id), ...hrefPlan.map((h) => h.id)])];
  await writeRollback(client, ids.filter((id) => !id.startsWith('drafts.')), 'before-small-boat-retire');
  const now = new Date().toISOString();
  const tx = client.transaction();
  for (const [o, n] of RETIRE) tx.patch(o, (p) => p.set({ hidden: true, 'migration.reviewFlag': 'superseded-duplicate', 'migration.supersededBy': n, 'migration.supersededAt': now }));
  for (const p of plan) tx.patch(p.id, (q) => (p.action === 'swap' ? q.set({ [`${p.path}._ref`]: p.to }) : q.unset([p.path])));
  for (const h of hrefPlan) tx.patch(h.id, (q) => q.set({ [h.path]: h.to }));
  await tx.commit();
  const tx2 = client.transaction();
  for (const [id, list] of Object.entries(RELATED)) tx2.patch(id, (q) => q.set({ relatedTours: rel(list) }));
  for (const [c, add] of Object.entries(cruiseAdd)) if (add.length) tx2.patch(c, (q) => q.setIfMissing({ relatedTours: [] }).append('relatedTours', rel(add)));
  await tx2.commit();
  const left = await client.fetch('count(*[references($ids) && !(_id in $ids) && !(_id in path("drafts.**"))])', { ids: OLDS });
  console.log(`APPLIED. Published documents still referencing retired pages: ${left}`);
} else console.log('\ndry run');
