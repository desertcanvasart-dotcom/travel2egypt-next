/**
 * Owner, 6 Dec 2026 ("Yes, all ten"): domestic flights are not included on the ten other live tours that still
 * listed them as included. Same wording as hassle-free-flights-out-2026-12-06.mjs, EN/ES/JA. No price field is touched.
 * The dahabiya page has an open draft: its body sentence gets the same edit, the draft is not published.
 *   node --env-file=<.env> scripts/itinerary-format/ten-tours-flights-out-2026-12-06.mjs [--locked] [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const SOURCE = 'Owner, 6 Dec 2026: domestic flights are not included.';
const L = ['en', 'es', 'ja'];
const TAIL = { en: ': quoted separately, as fares change with the season', es: ': se cotizan aparte, porque las tarifas cambian según la temporada', ja: '：運賃は季節によって変わるため、別途お見積もりします' };
const ES_ONE = ': se cotiza aparte, porque las tarifas cambian según la temporada';
const INTL = { en: 'International flights', es: 'Vuelos internacionales', ja: '国際線航空券' };
const ASWAN_HURGHADA = {
  en: ['Domestic flights Cairo → Aswan and Hurghada → Cairo'],
  es: ['Vuelos internos El Cairo → Asuán y Hurghada → El Cairo'],
  ja: ['国内線フライト カイロ→アスワン、ハルガダ→カイロ', '国内線カイロ→アスワン、ハルガダ→カイロ'],
};
// f: [old inclusion, route as listed under Not included]; one: a single flight (ES verb); first: no international-flights
// row, so the new row goes first; rows: overview text [old, new]; body: sentences that said the flight was included;
// locked: copy file, lockedLangs: languages it exists in.
const TOURS = [
  { id: 'tour.02-day-luxor-tour-by-plane-from-cairo', locked: '2-day-luxor-by-air-from-cairo', first: true,
    f: { en: ['Return domestic flights Cairo ↔ Luxor'], es: ['Vuelos nacionales de ida y vuelta El Cairo ↔ Luxor'], ja: ['カイロ ↔ ルクソールの国内線往復'] },
    rows: {
      en: ['return domestic flights between Cairo and Luxor.', 'return domestic flights between Cairo and Luxor, quoted separately.'],
      es: ['vuelos nacionales de ida y vuelta entre El Cairo y Luxor.', 'vuelos nacionales de ida y vuelta entre El Cairo y Luxor; se cotizan aparte.'],
      ja: ['カイロとルクソールを結ぶ国内線の往復。', 'カイロとルクソールを結ぶ国内線の往復（別途お見積もり）。'] },
    body: {
      en: ['return domestic flights included', 'return domestic flights quoted separately'],
      ja: ['往復の国内線、空港送迎、ホテル1泊込み', '空港送迎、ホテル1泊込み（往復の国内線は別途お見積もり）'] } },
  { id: 'tour.11-day-egypt-group-tour-cairo-red-sea-nile', locked: '11-day-group-cairo-red-sea-and-nile', f: {
    en: ['Domestic flights Cairo → Hurghada, Aswan → Abu Simbel → Aswan and Aswan → Cairo'],
    es: ['Vuelos internos El Cairo → Hurghada, Asuán → Abu Simbel → Asuán y Asuán → El Cairo'],
    ja: ['国内線フライト カイロ→ハルガダ、アスワン→アブ・シンベル→アスワン、アスワン→カイロ', '国内線カイロ→ハルガダ、アスワン→アブ・シンベル→アスワン、アスワン→カイロ'] } },
  { id: 'tour.7-days-luxury-dahabiya-cruise-on-the-nile', lockedLangs: [], first: true, one: true, draft: true,
    f: { en: ['Domestic flight to Cairo'], es: ['Vuelo doméstico a El Cairo'], ja: ['カイロへの国内線'] },
    body: {
      en: ['The domestic flight to Cairo is included.', 'The domestic flight to Cairo is quoted separately.'],
      es: ['El vuelo doméstico a El Cairo está incluido.', 'El vuelo doméstico a El Cairo se cotiza aparte.'],
      ja: ['カイロへの国内線が含まれます。', 'カイロへの国内線は別途お見積もりします。'] } },
  { id: 'wp-page-113004', locked: '14-day-egypt-family-holiday', f: ASWAN_HURGHADA },
  { id: 'wp-page-136519', locked: '7-day-egypt-tour-itinerary', lockedLangs: ['en'], one: true,
    f: { en: ['Domestic flight from Luxor to Cairo'], es: ['Vuelo doméstico de Luxor a El Cairo'], ja: ['ルクソール—カイロの国内線'] },
    rows: {
      en: ['a domestic flight from Luxor back to Cairo.', 'a domestic flight from Luxor back to Cairo, quoted separately.'],
      es: ['un vuelo doméstico de Luxor de vuelta a El Cairo.', 'un vuelo doméstico de Luxor de vuelta a El Cairo; se cotiza aparte.'],
      ja: ['ルクソールからカイロへ戻る国内線。', 'ルクソールからカイロへ戻る国内線（別途お見積もり）。'] } },
  { id: 'wp-page-237732', locked: '8-day-cairo-and-nile-cruise-family',
    f: {
      en: ['Domestic flights', 'Domestic flights Cairo → Luxor and Aswan → Cairo'],
      es: ['Vuelos internos', 'Vuelos internos El Cairo → Luxor y Asuán → El Cairo'],
      ja: ['国内線フライト', '国内線カイロ→ルクソール、アスワン→カイロ'] },
    rows: {
      en: ['Cairo to Luxor, and Aswan to Cairo, with airport assistance.', 'Cairo to Luxor, and Aswan to Cairo, quoted separately. Airport assistance is included.'],
      es: ['de El Cairo a Luxor y de Asuán a El Cairo, con asistencia en el aeropuerto.', 'de El Cairo a Luxor y de Asuán a El Cairo; se cotizan aparte. La asistencia en el aeropuerto está incluida.'],
      ja: ['カイロからルクソール、アスワンからカイロ。空港でのサポート付き。', 'カイロからルクソール、アスワンからカイロ（別途お見積もり）。空港でのサポートは含まれます。'] } },
  { id: 'wp-page-86836', locked: '11-day-pyramids-nile-and-red-sea', f: ASWAN_HURGHADA },
  { id: 'wp-page-89376', locked: '10-day-cairo-aswan-nile-cruise-sleeper-train', one: true,
    f: { en: ['The domestic flight from Luxor to Cairo'], es: ['El vuelo interno de Luxor a El Cairo'], ja: ['ルクソールからカイロまでの国内線'] },
    rows: {
      en: ['a domestic flight from Luxor to Cairo.', 'a domestic flight from Luxor to Cairo, quoted separately.'],
      es: ['un vuelo interno de Luxor a El Cairo.', 'un vuelo interno de Luxor a El Cairo; se cotiza aparte.'],
      ja: ['ルクソールからカイロまでの国内線。', 'ルクソールからカイロまでの国内線（別途お見積もり）。'] } },
  { id: 'wp-page-90335', locked: '14-day-nile-cruise-aswan-to-cairo', one: true, f: {
    en: ['Domestic flight Cairo → Aswan'], es: ['Vuelo interno El Cairo → Asuán'], ja: ['国内線フライト カイロ→アスワン', '国内線カイロ→アスワン'] } },
  { id: 'wp-page-90347', locked: '15-day-nile-cruise-cairo-to-aswan', one: true, f: {
    en: ['Domestic flight Aswan → Cairo'], es: ['Vuelo interno Asuán → El Cairo'], ja: ['国内線フライト アスワン→カイロ', '国内線アスワン→カイロ'] } },
];
const newLine = (t, l) => (t.f[l][1] ?? t.f[l][0]) + (t.one && l === 'es' ? ES_ONE : TAIL[l]);
const hasLocked = (t, l) => (t.lockedLangs ?? L).includes(l);
const lockedPath = (t, l) => new URL(`../../review/locked/${t.locked}${l === 'en' ? '' : `-${l}`}.md`, import.meta.url);
/** Replace `from` exactly once in every string below `node`; returns the number of replacements. */
const swap = (node, [from, to]) => {
  let n = 0;
  for (const k of Object.keys(node ?? {})) {
    const v = node[k];
    if (typeof v === 'string' && v.includes(from)) { node[k] = v.replace(from, to); n += v.split(from).length - 1; }
    else if (v && typeof v === 'object') n += swap(v, [from, to]);
  }
  return n;
};
const must1 = (n, what) => { if (n !== 1) throw new Error(`${what}: ${n} matches, expected 1`); };

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const docs = new Map();
for (const t of TOURS) docs.set(t.id, await c.getDocument(t.id));

if (process.argv.includes('--locked')) {
  const out = [];
  for (const t of TOURS) for (const l of L) {
    if (!hasLocked(t, l)) continue;
    const lines = readFileSync(lockedPath(t, l), 'utf8').split('\n');
    const one = (s) => { must1(lines.filter((x) => x === s).length, `${t.locked} ${l} "${s}"`); return lines.indexOf(s); };
    lines.splice(one(`- ${t.f[l][0]}`), 1);
    if (t.first) lines.splice(one(`- ${docs.get(t.id).exclusions.find((x) => x.lang === l).text}`), 0, `- ${newLine(t, l)}`);
    else lines.splice(one(`- ${INTL[l]}`) + 1, 0, `- ${newLine(t, l)}`);
    if (t.rows) must1(swap(lines, t.rows[l]), `${t.locked} ${l} row`);
    out.push([lockedPath(t, l), lines.join('\n')]);
  }
  for (const [p, s] of out) writeFileSync(p, s);
}

const tx = c.transaction();
const ids = [];
for (const t of TOURS) {
  const d = docs.get(t.id);
  const draft = await c.getDocument(`drafts.${t.id}`);
  if (!!draft !== !!t.draft) throw new Error(`${t.id}: draft ${draft ? 'exists' : 'missing'}, not expected`);
  let { inclusions } = d;
  let exclusions = d.exclusions ?? [];
  const itineraryIntro = structuredClone(d.itineraryIntro);
  const body = structuredClone(d.body);
  for (const l of L) {
    const old = inclusions.filter((x) => x.lang === l && x.text === t.f[l][0]);
    must1(old.length, `${t.id} ${l} flight inclusion`);
    inclusions = inclusions.filter((x) => x !== old[0]);
    const intl = exclusions.findIndex((x) => x.lang === l && x.text === INTL[l]);
    if ((intl < 0) !== !!t.first) throw new Error(`${t.id} ${l}: international flights row at ${intl}`);
    const firstAt = exclusions.findIndex((x) => x.lang === l);
    const at = t.first ? (firstAt < 0 ? exclusions.length : firstAt) : intl + 1;
    const text = newLine(t, l);
    if (hasLocked(t, l) && !readFileSync(lockedPath(t, l), 'utf8').split('\n').includes(`- ${text}`)) throw new Error(`${t.locked} ${l}: not in locked copy: ${text}`);
    exclusions = exclusions.toSpliced(at, 0, { _key: `ex-${l}-domestic-flights`, _type: 'productFact', lang: l, needsReview: false, source: SOURCE, text });
    console.log(`${t.id} ${l}: ${text}`);
    if (t.rows) { must1(swap(itineraryIntro.find((x) => x.lang === l), t.rows[l]), `${t.id} ${l} row`); console.log(`   row: ${t.rows[l][1]}`); }
    if (t.body?.[l]) {
      must1(swap(body.find((x) => x._key === l), t.body[l]), `${t.id} ${l} body`); console.log(`   body: ${t.body[l][1]}`);
      if (draft) must1(swap(draft.body.find((x) => x._key === l), t.body[l]), `draft ${t.id} ${l} body`);
    }
  }
  tx.patch(t.id, (p) => p.ifRevisionId(d._rev).set({ inclusions, exclusions, ...(t.rows ? { itineraryIntro } : {}), ...(t.body ? { body } : {}) }));
  ids.push(t.id);
  if (draft) { tx.patch(draft._id, (p) => p.ifRevisionId(draft._rev).set({ body: draft.body })); ids.push(draft._id); }
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, ids, 'before-ten-tours-flights-out');
await tx.commit();
console.log('APPLIED');
