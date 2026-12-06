/**
 * Owner, 6 Dec 2026 ("Yes, add the late lunch line to both tours"): on the Luxor → Hurghada day of the 10- and 12-day
 * group tours, lunch is at the Hurghada hotel on check-in, and late. EN/ES/JA, one sentence per page; locked copy too.
 *   node --env-file=<.env> scripts/itinerary-format/late-lunch-hurghada-2026-12-06.mjs [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const TEXT = {
  en: ['to Hurghada, where your all-inclusive hotel starts with lunch.', 'to Hurghada, with a late lunch at your all-inclusive hotel when you check in.'],
  es: ['hasta Hurgada, donde el todo incluido de tu hotel empieza con el almuerzo.', 'hasta Hurgada, con un almuerzo tardío en tu hotel todo incluido a la llegada.'],
  ja: ['オールインクルーシブのホテルは昼食から始まります。', 'オールインクルーシブのホテルにチェックインし、遅めの昼食をとります。'],
};
const TOURS = [
  ['tour.10-day-egypt-group-tour-cairo-nile-red-sea', 'g10', 7, '10-day-group-cairo-nile-red-sea'],
  ['tour.12-day-egypt-group-tour-cairo-dahabiya-red-sea', 'g12', 8, '12-day-group-dahabiya-nile-red-sea'],
];
const swap = (s, [a, b], where) => { if (s.split(a).length !== 2) throw new Error(`${where}: not found once: ${a}`); return s.replace(a, b); };

const apply = process.argv.includes('--apply');
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const tx = c.transaction();
const files = [];
for (const [id, key, n, locked] of TOURS) {
  if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists: handle it first`);
  const d = await c.getDocument(id);
  const itineraryDays = structuredClone(d.itineraryDays);
  for (const l of Object.keys(TEXT)) {
    const span = itineraryDays.find((x) => x._key === `${key}-${l}-${n}`).body.at(-1).children.at(-1);
    span.text = swap(span.text, TEXT[l], `${id} ${l}`);
    const path = new URL(`../../review/locked/${locked}${l === 'en' ? '' : `-${l}`}.md`, import.meta.url);
    files.push([path, swap(readFileSync(path, 'utf8'), TEXT[l], `${locked} ${l}`)]);
    console.log(`${key} ${l}: …${span.text.slice(-120)}`);
  }
  tx.patch(id, (p) => p.ifRevisionId(d._rev).set({ itineraryDays }));
}
if (!apply) { console.log('dry run'); process.exit(0); }
await writeRollback(c, TOURS.map((t) => t[0]), 'before-late-lunch');
await tx.commit();
for (const [path, md] of files) writeFileSync(path, md);
console.log('APPLIED');
