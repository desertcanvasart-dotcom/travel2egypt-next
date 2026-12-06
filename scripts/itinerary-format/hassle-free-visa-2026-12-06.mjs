/**
 * Hassle-Free Egypt (owner, 6 Dec 2026): five current packages on the hub, entry visa included on all five.
 * "Keep prices, absorb it": no price field is touched. The tours keep their own themes; the hub list is pinned.
 *  - visa row moves from "not included" to "included", EN/ES/JA
 *  - the 10, 11 and 13-day tours list the airport welcome their Day 1 already describes
 *  - hub summary and "What handled actually means" paragraph updated, EN/ES/JA
 * Locked copy in review/locked/ is updated in the same run (--locked), and Sanity strings are checked against it.
 *   node --env-file=<.env> scripts/itinerary-format/hassle-free-visa-2026-12-06.mjs [--locked] [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const HUB = 'tourLanding.hassle-free-egypt';
const SOURCE = 'Owner, 6 Dec 2026: Hassle-Free tours include the entry visa, prices unchanged.';
const L = ['en', 'es', 'ja'];
// Hub order.
const TOURS = [
  { id: 'wp-page-89895', locked: '8-day-cairo-and-nile-cruise-tour' },
  { id: 'wp-page-153242', locked: '4-day-cairo-pyramids-gem-old-cairo' },
  { id: 'wp-page-87255', locked: '10-day-egypt-cairo-alexandria-luxor-aswan', meet: true },
  { id: 'wp-page-90450', locked: '11-day-cairo-and-nile-cruise-round-trip', meet: true },
  { id: 'wp-page-89524', locked: '13-day-egypt-nile-sinai-and-red-sea', meet: true },
];
const OLD = { en: 'Egypt visa', es: 'Visado de Egipto', ja: 'エジプトのビザ' };
const VISA = {
  en: 'Egypt entry visa (single-entry tourist visa), for nationalities that can get it on arrival',
  es: 'Visado de entrada a Egipto (de turista, una sola entrada), para las nacionalidades que pueden obtenerlo a la llegada',
  ja: 'エジプトの入国ビザ（観光用シングルビザ。到着時に取得できる国籍の方が対象）',
};
const MEET = { en: 'Meet and greet at Cairo airport', es: 'Recibimiento en el aeropuerto de El Cairo', ja: 'カイロ空港でのお出迎え' };
const SUMMARY = {
  en: 'Private Egypt packages from 4 to 13 days, arranged before you land: airport welcome, transfers, guide and entry visa included (the visa for nationalities that can get it on arrival).',
  es: 'Paquetes privados por Egipto de 4 a 13 días, organizados antes de que aterrices: recibimiento en el aeropuerto, traslados, guía y visado de entrada incluidos (el visado, para las nacionalidades que pueden obtenerlo a la llegada).',
  ja: '4日間から13日間までの、エジプトのプライベートパッケージ。空港でのお出迎え、送迎、ガイド、入国ビザまで、ご到着前に手配し、料金に含まれています（ビザは、到着時に取得できる国籍の方が対象）。',
};
const INTRO = {
  en: ['swift airport transfers, the visa process explained, no standing', 'a welcome at Cairo airport, swift transfers, the entry visa included in the price (for nationalities that can get it on arrival), no standing'],
  es: ['traslados aeroportuarios rápidos, el proceso de visado explicado, sin tener', 'recibimiento en el aeropuerto de El Cairo, traslados rápidos, el visado de entrada incluido en el precio (para las nacionalidades que pueden obtenerlo a la llegada), sin tener'],
  ja: ['迅速な空港送迎、ビザ手続きの解説、', 'カイロ空港でのお出迎え、迅速な送迎、料金に含まれる入国ビザ（到着時に取得できる国籍の方が対象）、'],
};
const lockedPath = (t, l) => new URL(`../../review/locked/${t.locked}${l === 'en' ? '' : `-${l}`}.md`, import.meta.url);

if (process.argv.includes('--locked')) for (const t of TOURS) for (const l of L) {
  const lines = readFileSync(lockedPath(t, l), 'utf8').split('\n');
  const ex = lines.indexOf(`- ${OLD[l]}`);
  if (ex < 0 || lines.lastIndexOf(`- ${OLD[l]}`) !== ex) throw new Error(`${t.locked} ${l}: visa line not found once`);
  lines.splice(ex, 1);
  // The last bullet before the "Not included" heading is the end of the included list.
  let h = ex; while (!lines[h].startsWith('**')) h--;
  let end = h - 1; while (!lines[end].startsWith('- ')) end--;
  lines.splice(end + 1, 0, ...(t.meet ? [`- ${MEET[l]}`] : []), `- ${VISA[l]}`);
  writeFileSync(lockedPath(t, l), lines.join('\n'));
}

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const ids = [...TOURS.map((t) => t.id), HUB];
for (const id of ids) if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists: handle it first`);
const tx = c.transaction();
const prices = {};
for (const t of TOURS) {
  const d = await c.getDocument(t.id);
  if (d.hidden) throw new Error(`${t.id} is hidden`);
  prices[t.id] = JSON.stringify([d.priceFrom, d.guideLanguagePrices]);
  let { inclusions, exclusions } = d;
  for (const l of L) {
    const md = readFileSync(lockedPath(t, l), 'utf8').split('\n');
    const add = [...(t.meet ? [['meet', MEET[l]]] : []), ['visa', VISA[l]]];
    for (const [, text] of add) if (!md.includes(`- ${text}`)) throw new Error(`${t.locked} ${l}: not in locked copy: ${text}`);
    if (md.includes(`- ${OLD[l]}`)) throw new Error(`${t.locked} ${l}: old visa line still in locked copy`);
    const old = exclusions.filter((x) => x.lang === l && x.text === OLD[l]);
    if (old.length !== 1) throw new Error(`${t.id} ${l}: ${old.length} visa exclusions`);
    exclusions = exclusions.filter((x) => x !== old[0]);
    const at = inclusions.findLastIndex((x) => x.lang === l) + 1;
    if (!at) throw new Error(`${t.id} ${l}: no inclusions`);
    inclusions = inclusions.toSpliced(at, 0, ...add.map(([k, text]) => ({ _key: `hf-in-${l}-${k}`, _type: 'productFact', lang: l, needsReview: false, source: SOURCE, text })));
  }
  console.log(`${t.id} €${d.priceFrom}: inclusions ${d.inclusions.length}→${inclusions.length}, exclusions ${d.exclusions.length}→${exclusions.length}`);
  tx.patch(t.id, (p) => p.ifRevisionId(d._rev).set({ inclusions, exclusions }));
}
const hub = await c.getDocument(HUB);
if (hub.relatedTours?.length) throw new Error(`${HUB} is already curated`);
const intro = structuredClone(hub.intro);
for (const l of L) {
  let n = 0;
  for (const b of intro.find((x) => x._key === l).value) for (const s of b.children ?? []) if (s.text?.includes(INTRO[l][0])) { s.text = s.text.replace(INTRO[l][0], INTRO[l][1]); n++; console.log(`hub ${l}: ${s.text.slice(0, 230)}`); }
  if (n !== 1) throw new Error(`hub intro ${l}: ${n} matches`);
}
const summary = hub.summary.map((x) => ({ ...x, value: SUMMARY[x._key] ?? x.value }));
tx.patch(HUB, (p) => p.ifRevisionId(hub._rev).set({ intro, summary, relatedTours: TOURS.map((t) => ({ _key: `pin-${t.id}`, _type: 'reference', _ref: t.id })) }));
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }

await writeRollback(c, ids, 'before-hassle-free-visa');
await tx.commit();
for (const t of TOURS) {
  const d = await c.getDocument(t.id);
  if (JSON.stringify([d.priceFrom, d.guideLanguagePrices]) !== prices[t.id]) throw new Error(`${t.id}: price changed`);
}
console.log('APPLIED, prices unchanged; hub list', (await c.getDocument(HUB)).relatedTours.map((r) => r._ref).join(', '));
