/**
 * Owner, 6 Dec 2026: the airport representative can hand guests the visa before passport control ("Yes, they can").
 * Says so in the visa inclusion on the five Hassle-Free packages and in the hub intro, EN/ES/JA. Runs after
 * hassle-free-visa-2026-12-06.mjs. No price field is touched.
 *   node --env-file=<.env> scripts/itinerary-format/hassle-free-visa-handover-2026-12-06.mjs [--locked] [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const HUB = 'tourLanding.hassle-free-egypt';
const SOURCE = 'Owner, 6 Dec 2026: entry visa included, handed over by our representative before passport control.';
const L = ['en', 'es', 'ja'];
const TOURS = {
  'wp-page-89895': '8-day-cairo-and-nile-cruise-tour',
  'wp-page-153242': '4-day-cairo-pyramids-gem-old-cairo',
  'wp-page-87255': '10-day-egypt-cairo-alexandria-luxor-aswan',
  'wp-page-90450': '11-day-cairo-and-nile-cruise-round-trip',
  'wp-page-89524': '13-day-egypt-nile-sinai-and-red-sea',
};
const VISA = {
  en: ['Egypt entry visa (single-entry tourist visa), for nationalities that can get it on arrival', 'Egypt entry visa (single-entry tourist visa), handed to you by our representative before passport control, for nationalities that can get it on arrival'],
  es: ['Visado de entrada a Egipto (de turista, una sola entrada), para las nacionalidades que pueden obtenerlo a la llegada', 'Visado de entrada a Egipto (de turista, una sola entrada), que nuestro representante te entrega antes del control de pasaportes, para las nacionalidades que pueden obtenerlo a la llegada'],
  ja: ['エジプトの入国ビザ（観光用シングルビザ。到着時に取得できる国籍の方が対象）', 'エジプトの入国ビザ（観光用シングルビザ。入国審査の前に現地係員がお渡しします。到着時に取得できる国籍の方が対象）'],
};
const INTRO = {
  en: ['the entry visa included in the price (for', 'the entry visa included in the price and handed to you before passport control (for'],
  es: ['el visado de entrada incluido en el precio (para', 'el visado de entrada incluido en el precio y entregado antes del control de pasaportes (para'],
  ja: ['料金に含まれる入国ビザ（到着時', '料金に含まれ、入国審査の前にお渡しする入国ビザ（到着時'],
};
const lockedPath = (f, l) => new URL(`../../review/locked/${f}${l === 'en' ? '' : `-${l}`}.md`, import.meta.url);

if (process.argv.includes('--locked')) for (const f of Object.values(TOURS)) for (const l of L) {
  const parts = readFileSync(lockedPath(f, l), 'utf8').split(`- ${VISA[l][0]}\n`);
  if (parts.length !== 2) throw new Error(`${f} ${l}: visa line not found once`);
  writeFileSync(lockedPath(f, l), parts.join(`- ${VISA[l][1]}\n`));
}

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const ids = [...Object.keys(TOURS), HUB];
for (const id of ids) if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists: handle it first`);
const tx = c.transaction();
for (const [id, f] of Object.entries(TOURS)) {
  const d = await c.getDocument(id);
  const inclusions = structuredClone(d.inclusions);
  for (const l of L) {
    const rows = inclusions.filter((x) => x.lang === l && x.text === VISA[l][0]);
    if (rows.length !== 1) throw new Error(`${id} ${l}: ${rows.length} visa rows`);
    if (!readFileSync(lockedPath(f, l), 'utf8').split('\n').includes(`- ${VISA[l][1]}`)) throw new Error(`${f} ${l}: not in locked copy`);
    Object.assign(rows[0], { text: VISA[l][1], source: SOURCE });
  }
  tx.patch(id, (p) => p.ifRevisionId(d._rev).set({ inclusions }));
}
const hub = await c.getDocument(HUB);
const intro = structuredClone(hub.intro);
for (const l of L) {
  const hits = intro.find((x) => x._key === l).value.flatMap((b) => b.children ?? []).filter((s) => s.text?.includes(INTRO[l][0]));
  if (hits.length !== 1) throw new Error(`hub ${l}: ${hits.length} matches`);
  hits[0].text = hits[0].text.replace(...INTRO[l]);
  console.log(`hub ${l}: ${hits[0].text.slice(0, 260)}`);
}
tx.patch(HUB, (p) => p.ifRevisionId(hub._rev).set({ intro }));
if (!process.argv.includes('--apply')) { console.log('dry run OK'); process.exit(0); }
await writeRollback(c, ids, 'before-hassle-free-visa-handover');
await tx.commit();
console.log('APPLIED', await c.fetch('*[_id in $ids]{"en": slug[_key=="en"][0].value.current, "es": slug[_key=="es"][0].value.current, "ja": slug[_key=="ja"][0].value.current}', { ids }));
