/**
 * Retire the Jerusalem, Dead Sea & Bethlehem group day trip from Sharm (owner, 28 Nov 2026: "Use your defaults";
 * default for open item C/Jerusalem: retire with a redirect). The old page promised visa and border terms we cannot
 * back up (Taba exit, ETA-IL, Israeli-side guiding, West Bank entry), and no operator is confirmed.
 *   tour.jerusalem-dead-sea-bethlehem-group-day-tour-from-sharm → hidden (and its draft), retired-not-sold
 *   EN/ES/JA URLs 301 → the Sharm El Sheikh small-group day tours page.
 * Cards: removed from the 4 tours that listed it (no tour to swap in).
 *   node --env-file=<.env> scripts/day-tour-format/retire-jerusalem-day-trip-2026-11-28.mjs [--apply | --redirects]
 */
import { createClient } from '@sanity/client';
import { readFileSync, writeFileSync } from 'node:fs';
import { writeRollback } from '../lib/content-gates.mjs';
const OLD = 'tour.jerusalem-dead-sea-bethlehem-group-day-tour-from-sharm';
const TO = 'tourLanding.sharm-el-sheikh-small-group-day-tours';
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const old = await c.getDocument(OLD), to = await c.getDocument(TO);
const url = (d, l) => `${l === 'en' ? '' : `/${l}`}/${d.slug.find((s) => s._key === l).value.current}`;
if (process.argv.includes('--redirects')) {
  const file = new URL('../../migration/redirect-map.generated.ts', import.meta.url);
  let src = readFileSync(file, 'utf8');
  const head = src.indexOf('export const redirects: RedirectRule[] = [') + 'export const redirects: RedirectRule[] = ['.length;
  const rows = JSON.parse('[' + src.slice(head, src.lastIndexOf('];')).trim().replace(/,\s*$/, '') + ']');
  const add = [];
  for (const l of ['en', 'es', 'ja']) {
    const from = url(old, l), dest = url(to, l);
    let rep = 0; for (const r of rows) if (r.destination === from) { r.destination = dest; rep++; }
    if (!rows.some((r) => r.source === from)) add.push({ source: from, destination: dest, permanent: true });
    console.log(`${from} → ${dest}${rep ? ` (${rep} repointed)` : ''}`);
  }
  const all = [...add, ...rows];
  writeFileSync(file, src.slice(0, head) + '\n' + all.map((r) => '  ' + JSON.stringify(r, null, 2).replace(/\n/g, '\n  ')).join(',\n') + '\n];\n');
  console.log(`+${add.length} rows, ${all.length} total`); process.exit(0);
}
const refs = await c.fetch('*[references($id) && !(_id in path("drafts.**"))]{_id, relatedTours, endTours}', { id: OLD });
const hide = { hidden: true, 'migration.reviewFlag': 'retired-not-sold', 'migration.supersededBy': TO, 'migration.supersededAt': new Date().toISOString() };
const tx = c.transaction().patch(OLD, (p) => p.set(hide));
const draft = await c.getDocument(`drafts.${OLD}`);
if (draft) tx.patch(`drafts.${OLD}`, (p) => p.set(hide));
for (const d of refs) for (const f of ['relatedTours', 'endTours']) for (const it of d[f] ?? []) if (it._ref === OLD) { console.log(`  ${d._id} ${f}[${it._key}]: remove`); tx.patch(d._id, (p) => p.unset([`${f}[_key=="${it._key}"]`])); }
console.log(`hide ${OLD}${draft ? ' (+ draft)' : ''}`);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [OLD, ...(draft ? [`drafts.${OLD}`] : []), ...refs.map((r) => r._id)], 'before-retire-jerusalem');
await tx.commit();
console.log('APPLIED; still referenced by:', await c.fetch('count(*[references($id) && !(_id in path("drafts.**"))])', { id: OLD }));
