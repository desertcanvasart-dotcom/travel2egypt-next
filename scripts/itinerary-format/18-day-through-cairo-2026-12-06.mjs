/**
 * Owner, 6 Dec 2026 ("Yes, publish it"): no direct Hurghada–Sharm flight to count on, so day 12 of the 18-day tour
 * (wp-page-89353) flies through Cairo; day 9 gets the confirmed Luxor–Hurghada drive, 4–5 h. EN/ES/JA, no price field.
 *   node --env-file=<.env> scripts/itinerary-format/18-day-through-cairo-2026-12-06.mjs [--locked] [--apply]
 * --locked rewrites review/locked first; the Sanity write refuses any text that is not in the locked copy.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const ID = 'wp-page-89353';
const E = {
  en: {
    day9: [['takes three to four hours', 'takes four to five hours']],
    day12: [
      ['A flight to Sharm El Sheikh, at the tip of the Sinai Peninsula.', 'Two short flights, changing in Cairo, take you to Sharm El Sheikh, at the tip of the Sinai Peninsula.'],
      ['The rest of the day is free.', 'Whatever is left of the day is free.'],
    ],
    travel: ['Domestic flight Hurghada → Sharm El Sheikh', 'Domestic flights Hurghada → Cairo and Cairo → Sharm El Sheikh'],
    out: ['Abu Simbel → Aswan and Hurghada → Sharm El Sheikh', 'Abu Simbel → Aswan, Hurghada → Cairo and Cairo → Sharm El Sheikh'],
  },
  es: {
    day9: [['dura de tres a cuatro horas', 'dura de cuatro a cinco horas']],
    day12: [
      ['Un vuelo a Sharm el-Sheij, en la punta de la península del Sinaí.', 'Dos vuelos cortos, con escala en El Cairo, te llevan a Sharm el-Sheij, en la punta de la península del Sinaí.'],
      ['El resto del día es libre.', 'Lo que quede del día es libre.'],
    ],
    travel: ['vuelo interno Hurghada → Sharm el-Sheij', 'vuelos internos Hurghada → El Cairo y El Cairo → Sharm el-Sheij'],
    out: ['Abu Simbel → Asuán y Hurghada → Sharm el-Sheij', 'Abu Simbel → Asuán, Hurghada → El Cairo y El Cairo → Sharm el-Sheij'],
  },
  ja: {
    day9: [['東部砂漠を越えて3〜4時間', '東部砂漠を越えて4〜5時間']],
    day12: [
      ['シナイ半島の先端にあるシャルム・エル・シェイクへフライト。', 'カイロで乗り継ぎ、短いフライト2本でシナイ半島の先端にあるシャルム・エル・シェイクへ。'],
      ['この日の残りはご自由に。', '到着後はご自由に。'],
    ],
    travel: ['国内線ハルガダ→シャルム・エル・シェイク', '国内線ハルガダ→カイロ、カイロ→シャルム・エル・シェイク'],
    out: ['アブ・シンベル→アスワン、ハルガダ→シャルム・エル・シェイク', 'アブ・シンベル→アスワン、ハルガダ→カイロ、カイロ→シャルム・エル・シェイク'],
  },
};
const swap = (s, [a, b]) => { if (s.split(a).length !== 2) throw new Error(`not found once: ${a}`); return s.replace(a, b); };

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
if (await c.getDocument(`drafts.${ID}`)) throw new Error('draft exists: handle it first');
const d = await c.getDocument(ID);
const itineraryDays = structuredClone(d.itineraryDays);
const exclusions = structuredClone(d.exclusions);
for (const l of Object.keys(E)) {
  const path = new URL(`../../review/locked/18-day-grand-tour-of-egypt${l === 'en' ? '' : `-${l}`}.md`, import.meta.url);
  let md = readFileSync(path, 'utf8');
  const change = (old, pairs) => {
    const next = pairs.reduce(swap, old);
    if (process.argv.includes('--locked')) md = swap(md, [old, next]);
    if (!md.includes(next)) throw new Error(`${l}: not in locked copy: ${next}`);
    console.log(`${l}: ${next}\n`);
    return next;
  };
  for (const n of [9, 12]) {
    const span = itineraryDays.find((x) => x._key === `dah-${l}-${n}`).body[0].children[0];
    span.text = change(span.text, E[l][`day${n}`]);
  }
  const day12 = itineraryDays.find((x) => x._key === `dah-${l}-12`);
  day12.travel = change(day12.travel, [E[l].travel]);
  const out = exclusions.find((x) => x._key === `ex-${l}-domestic-flights`);
  out.text = change(out.text, [E[l].out]);
  if (process.argv.includes('--locked')) writeFileSync(path, md);
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [ID], 'before-18-day-through-cairo');
await c.patch(ID).ifRevisionId(d._rev).set({ itineraryDays, exclusions }).commit();
console.log('APPLIED');
