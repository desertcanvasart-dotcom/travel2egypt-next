/**
 * Owner, 6 Dec 2026 ("Yes, move them"): domestic flights are not included on the 18-day tour (wp-page-89353).
 * Same wording and checks as hassle-free-flights-out-2026-12-06.mjs, EN/ES/JA. No price field is touched.
 *   node --env-file=<.env> scripts/itinerary-format/18-day-flights-out-2026-12-06.mjs [--locked] [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const SOURCE = 'Owner, 6 Dec 2026: domestic flights are not included.';
const L = ['en', 'es', 'ja'];
const TAIL = { en: ': quoted separately, as fares change with the season', es: ': se cotizan aparte, porque las tarifas cambian según la temporada', ja: '：運賃は季節によって変わるため、別途お見積もりします' };
const ROW_TAIL = { en: [/\.$/, ', quoted separately.'], es: [/\.$/, '; se cotizan aparte.'], ja: [/。$/, '（別途お見積もり）。'] };
const INTL = { en: 'International flights', es: 'Vuelos internacionales', ja: '国際線航空券' };
const ROW_LABEL = { en: 'Flights', es: 'Vuelos', ja: 'フライト' };
// [old inclusion, route as listed under Not included]
const TOURS = [
  { id: 'wp-page-89353', locked: '18-day-grand-tour-of-egypt', f: {
    en: ['Domestic flights Cairo → Abu Simbel, Abu Simbel → Aswan and Hurghada → Sharm El Sheikh'],
    es: ['Vuelos internos El Cairo → Abu Simbel, Abu Simbel → Asuán y Hurghada → Sharm el-Sheij'],
    ja: ['国内線フライト カイロ→アブ・シンベル、アブ・シンベル→アスワン、ハルガダ→シャルム・エル・シェイク', '国内線カイロ→アブ・シンベル、アブ・シンベル→アスワン、ハルガダ→シャルム・エル・シェイク'] } },
];
const newLine = (t, l) => (t.f[l][1] ?? t.f[l][0]) + TAIL[l];
const lockedPath = (t, l) => new URL(`../../review/locked/${t.locked}${l === 'en' ? '' : `-${l}`}.md`, import.meta.url);

if (process.argv.includes('--locked')) for (const t of TOURS) for (const l of L) {
  const lines = readFileSync(lockedPath(t, l), 'utf8').split('\n');
  const one = (s) => { const i = lines.indexOf(s); if (i < 0 || lines.lastIndexOf(s) !== i) throw new Error(`${t.locked} ${l}: not found once: ${s}`); return i; };
  lines.splice(one(`- ${t.f[l][0]}`), 1);
  lines.splice(one(`- ${INTL[l]}`) + 1, 0, `- ${newLine(t, l)}`);
  if (t.row) {
    const i = lines.findIndex((x) => x.startsWith(`**${ROW_LABEL[l]}`));
    if (i < 0) throw new Error(`${t.locked} ${l}: no flights row`);
    lines[i] = lines[i].replace(...ROW_TAIL[l]);
  }
  writeFileSync(lockedPath(t, l), lines.join('\n'));
}

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const tx = c.transaction();
for (const t of TOURS) {
  if (await c.getDocument(`drafts.${t.id}`)) throw new Error(`drafts.${t.id} exists: handle it first`);
  const d = await c.getDocument(t.id);
  let { inclusions, exclusions } = d;
  const itineraryIntro = structuredClone(d.itineraryIntro);
  for (const l of L) {
    const md = readFileSync(lockedPath(t, l), 'utf8');
    const old = inclusions.filter((x) => x.lang === l && x.text === t.f[l][0]);
    if (old.length !== 1) throw new Error(`${t.id} ${l}: ${old.length} flight inclusions`);
    inclusions = inclusions.filter((x) => x !== old[0]);
    const at = exclusions.findIndex((x) => x.lang === l && x.text === INTL[l]);
    if (at < 0) throw new Error(`${t.id} ${l}: no international flights row`);
    const text = newLine(t, l);
    if (!md.split('\n').includes(`- ${text}`)) throw new Error(`${t.locked} ${l}: not in locked copy: ${text}`);
    exclusions = exclusions.toSpliced(at + 1, 0, { _key: `ex-${l}-domestic-flights`, _type: 'productFact', lang: l, needsReview: false, source: SOURCE, text });
    console.log(`${t.id} ${l}: ${text}`);
    if (t.row) {
      const rows = itineraryIntro.find((x) => x.lang === l).stayRows.filter((r) => r.label === ROW_LABEL[l]);
      if (rows.length !== 1) throw new Error(`${t.id} ${l}: ${rows.length} flights rows`);
      rows[0].text = rows[0].text.replace(...ROW_TAIL[l]);
      if (!md.includes(rows[0].text)) throw new Error(`${t.locked} ${l}: row not in locked copy: ${rows[0].text}`);
      console.log(`   row: ${rows[0].text}`);
    }
  }
  for (const b of d.body ?? []) for (const p of b.value ?? []) for (const s of p.children ?? []) if (/(flight|vuelo|国内線|フライト)/i.test(s.text ?? '') && /(includ|inclu|含)/i.test(s.text)) console.log(`   BODY ${b._key}: ${s.text.slice(0, 400)}`);
  tx.patch(t.id, (p) => p.ifRevisionId(d._rev).set({ inclusions, exclusions, ...(t.row ? { itineraryIntro } : {}) }));
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, TOURS.map((t) => t.id), 'before-18-day-flights-out');
await tx.commit();
console.log('APPLIED');
