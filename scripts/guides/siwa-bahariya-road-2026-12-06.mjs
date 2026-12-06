/**
 * Siwa–Bahariya road (owner, 6 Dec 2026: foreign guests can use it with a permit; wording approved "Yes, publish it").
 * The Siwa pages called it closed since ~2019 while both Desert Horizons tours drive it. The guides now say: not open
 * to independent travellers, permit through a licensed operator, UK advice against non-essential travel (FCDO page
 * of 4 Dec 2026). Both tours get a permit + insurance line. EN/ES/JA. Guides with a draft get the same edit in the
 * draft; the draft is not published.
 *   node --env-file=<.env> scripts/guides/siwa-bahariya-road-2026-12-06.mjs [--locked] [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const ROAD = {
  en: 'The desert road between Siwa and Bahariya, about 400 kilometres, is not open to independent travellers. Foreign visitors can use it only with a permit arranged in advance by a licensed operator, in a 4WD with an experienced driver, and there are military checkpoints on the way. The UK government advises against all but essential travel on this road, so check your own government’s advice and your travel insurance before you book.',
  es: 'La carretera del desierto entre Siwa y Bahariya, de unos 400 kilómetros, no está abierta a quienes viajan por su cuenta. Los visitantes extranjeros solo pueden usarla con un permiso gestionado de antemano por un operador con licencia, en un 4×4 y con un conductor experimentado, y hay controles militares en el camino. El Gobierno del Reino Unido desaconseja todos los viajes no esenciales por esta carretera, así que consulta las recomendaciones de tu propio gobierno y tu seguro de viaje antes de reservar.',
  ja: 'シワとバハリヤを結ぶ約400キロの砂漠の道路は、個人旅行者には開放されていません。外国人旅行者が通行できるのは、認可を受けた旅行会社が事前に許可を取得し、経験豊富なドライバーが運転する4WDで移動する場合に限られ、途中には軍の検問所があります。英国政府はこの道路について、不要不急の渡航を控えるよう勧告しています。ご予約の前に、ご自身の国の渡航情報と旅行保険の補償内容をご確認ください。',
};
const TOUR = {
  en: 'The road from Bahariya to Siwa needs a permit, which we arrange. The UK government advises against all but essential travel on it, so check that your travel insurance covers this route.',
  es: 'La carretera de Bahariya a Siwa requiere un permiso, que gestionamos nosotros. El Gobierno del Reino Unido desaconseja todos los viajes no esenciales por ella, así que comprueba que tu seguro de viaje cubra esta ruta.',
  ja: 'バハリーヤからシワへの道路には許可が必要で、当社が手配します。英国政府はこの道路について不要不急の渡航を控えるよう勧告していますので、旅行保険がこのルートを補償するかご確認ください。',
};
// The 7-day page addresses the reader as "usted".
const TOUR7 = { ...TOUR, es: TOUR.es.replace('comprueba que tu seguro', 'compruebe que su seguro') };
const ALL = null; // replace the whole span
const G = 'guideArticle.siwa-oasis.';
// [field, lang, span key, old text (ALL = whole span), new text]
const EDITS = {
  [`${G}how-to-go-in-siwa-oasis`]: [
    ['body', 'en', '000000000016', ALL, 'The alternative desert route between Siwa and Bahariya is not open to independent travellers. It needs a permit arranged in advance (see below), so ordinary travellers should not plan around it.'],
    ['body', 'en', '000000000064', ALL, ROAD.en],
    ['body', 'es', '000000000030', ALL, ROAD.es],
    ['body', 'ja', '00000000001e', ALL, 'シワとバハリヤを結ぶもう一つの砂漠ルートは、個人旅行者には開放されていません。事前の許可が必要なため（後述）、普通の旅行者はそれを当てにして計画すべきではありません。'],
    ['body', 'ja', '000000000078', ALL, ROAD.ja],
  ],
  [`${G}getting-around-in-siwa-oasis`]: [
    ['body', 'en', '000000000080', 'Access can depend on security permissions, vehicle type, experienced drivers, and the current position of local authorities — and the route has been closed to civilian traffic since around 2019.', ROAD.en],
    ['body', 'es', null, 'a partir de 2019 esta ruta estaba sujeta a restricciones militares y puede requerir permisos: verifica localmente antes de intentarla', 'solo con un permiso gestionado de antemano por un operador con licencia; véase más abajo'],
    ['body', 'es', '000000000023', ALL, ROAD.es],
    ['body', 'ja', '00000000009a', 'アクセスは、治安上の許可、車種、経験あるドライバー、地元当局の現在の方針に左右されることがあり――そしてこのルートは2019年ごろから民間交通に閉鎖されています。', ROAD.ja],
  ],
  [`${G}tours-in-siwa-oasis`]: [
    ['body', 'en', '00000000008c', ALL, ROAD.en],
    ['body', 'en', null, 'with required advance permits for the White Desert area, but they cannot currently be reached as an extension of a Siwa itinerary by road.', 'with required advance permits for the White Desert area. They can be combined with Siwa by road only with the permit described above.'],
    ['body', 'en', '000000000090', ALL, 'Ask any operator offering the crossing to confirm the permit for your dates.'],
    ['body', 'es', null, 'no implican la carretera cerrada de ', 'no implican la carretera de '],
    ['body', 'es', null, 'Algunos itinerarios antiguos describen', 'Algunos itinerarios describen'],
    ['body', 'es', '000000000037', ALL, ROAD.es],
    ['body', 'es', null, 'para la zona del Desierto Blanco), pero actualmente no pueden alcanzarse como extensión de un itinerario de Siwa por carretera. Cualquier operador turístico que ofrezca una ruta directa Siwa–Bahariya debe confirmar el acceso actual con evidencia específica y actual antes de comprometer el itinerario.', 'para la zona del Desierto Blanco). Solo pueden combinarse con Siwa por carretera con el permiso descrito arriba. Pide al operador que te confirme el permiso para tus fechas.'],
    ['body', 'es', '00000000003b', ALL, 'Sin ese permiso, quien quiera ver tanto Siwa como el Desierto Blanco debe planificarlos como viajes separados desde El Cairo.'],
    ['body', 'ja', '0000000000a8', ALL, ROAD.ja],
    ['body', 'ja', null, '白砂漠エリアには事前許可が必要ですが、現在シワの行程の延長として道路で到達することはできません。', '白砂漠エリアには事前許可が必要です。シワと道路で組み合わせられるのは、上記の許可がある場合に限られます。'],
    ['body', 'ja', '0000000000ac', ALL, 'この区間を提案する旅行会社には、ご自身の日程で許可が取れているかを確認してください。'],
  ],
  'wp-page-58932': [
    ['overview', 'es', 'c04ac1b044d8', 'La ruta del desierto entre Siwa y Bahariya está cerrada al tráfico civil desde aproximadamente 2019. En varias ocasiones ha regido un sistema de permisos en la zona; comprueba los requisitos actuales antes de viajar.', 'La ruta del desierto entre Siwa y Bahariya no está abierta a quienes viajan por su cuenta: solo se puede usar con un permiso gestionado de antemano por un operador con licencia, y el Gobierno del Reino Unido desaconseja todos los viajes no esenciales por ella.'],
  ],
};
// seo strings (EN): [doc, seo field, old, new]
const SEO = [
  [`${G}how-to-go-in-siwa-oasis`, 'title', 'the Bahariya Closure', 'the Bahariya Road Permit'],
  [`${G}how-to-go-in-siwa-oasis`, 'description', 'a Bahariya road closed since around 2019', 'a Bahariya road that needs a permit'],
  [`${G}tours-in-siwa-oasis`, 'title', 'Bahariya Closure', 'Bahariya Road Permit'],
  [`${G}tours-in-siwa-oasis`, 'description', 'an FCDO-flagged Bahariya road closed to civilian traffic', 'an FCDO-flagged Bahariya road that needs a permit'],
];
const T8 = 'tour.desert-horizons-8-day-bahariya-siwa';
const T7 = 'wp-page-155539';
const L = ['en', 'es', 'ja'];
const lockedPath = (l) => new URL(`../../review/locked/8-day-desert-horizons-bahariya-siwa${l === 'en' ? '' : `-${l}`}.md`, import.meta.url);
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const tx = c.transaction();
const touched = [];

for (const [base, edits] of Object.entries(EDITS)) for (const id of [base, `drafts.${base}`]) {
  const d = await c.getDocument(id);
  if (!d) continue;
  const set = {};
  for (const [field, lang, key, old, text] of edits) {
    set[field] ??= structuredClone(d[field]);
    const spans = set[field].find((x) => x._key === lang).value.flatMap((b) => b.children ?? []);
    const hits = spans.filter((s) => (key ? s._key === key : true) && (old === ALL ? true : s.text?.includes(old)));
    if (hits.length !== 1) throw new Error(`${id} ${lang} ${key ?? old.slice(0, 40)}: ${hits.length} matches`);
    if (old === ALL && !/Siwa|シワ|ese|Bahariya|許可|carretera/.test(hits[0].text)) throw new Error(`${id} ${key}: unexpected text ${hits[0].text.slice(0, 80)}`);
    hits[0].text = old === ALL ? text : hits[0].text.replace(old, text);
  }
  for (const [doc, f, old, text] of SEO.filter((x) => x[0] === base)) {
    set.seo ??= structuredClone(d.seo);
    const row = set.seo?.[f]?.find((x) => x._key === 'en');
    if (!row?.value.includes(old)) throw new Error(`${id} seo.${f}: not found`);
    row.value = row.value.replace(old, text);
  }
  const left = JSON.stringify({ ...d, ...set }).match(/[^"]{0,60}(closed to civilian|closed since|Closure|cerrada al|carretera cerrada|閉鎖されて)[^"]{0,40}/g);
  console.log(`${id}: ${edits.length} text edits${set.seo ? ', seo' : ''}${left ? ` · STILL: ${left.join(' | ')}` : ''}`);
  tx.patch(id, (p) => p.ifRevisionId(d._rev).set(set));
  touched.push(id);
}

if (process.argv.includes('--locked')) for (const l of L) {
  const lines = readFileSync(lockedPath(l), 'utf8').split('\n');
  const i = lines.findLastIndex((x) => x.startsWith('- ') && x.includes('402'));
  if (i < 0 || lines.includes(`- ${TOUR[l]}`)) throw new Error(`locked 8-day ${l}: anchor missing or already done`);
  lines.splice(i + 1, 0, `- ${TOUR[l]}`);
  writeFileSync(lockedPath(l), lines.join('\n'));
}
for (const id of [T8, T7]) if (await c.getDocument(`drafts.${id}`)) throw new Error(`drafts.${id} exists: handle it first`);
const d8 = await c.getDocument(T8);
const itineraryIntro = structuredClone(d8.itineraryIntro);
for (const l of L) {
  if (!readFileSync(lockedPath(l), 'utf8').split('\n').includes(`- ${TOUR[l]}`)) throw new Error(`8-day ${l}: line not in locked copy`);
  const w = itineraryIntro.find((x) => x.lang === l).worthKnowing;
  if (!w.at(-1).includes('402')) throw new Error(`8-day ${l}: unexpected worthKnowing`);
  w.push(TOUR[l]);
}
tx.patch(T8, (p) => p.ifRevisionId(d8._rev).set({ itineraryIntro }));
// The 7-day page has no "Worth knowing" block: the line follows the paragraph about the road.
const d7 = await c.getDocument(T7);
const body = structuredClone(d7.body);
for (const { _key: l, value } of body) {
  if (!TOUR7[l]) continue;
  const i = value.findIndex((b) => b._key === '000000000019');
  if (i < 0 || !/480/.test(value[i].children.map((s) => s.text).join('')) || value.some((b) => b._key === 'siwa-permit')) throw new Error(`7-day ${l}: road paragraph`);
  value.splice(i + 1, 0, { _key: 'siwa-permit', _type: 'block', style: 'normal', markDefs: [], children: [{ _key: 'siwa-permit-0', _type: 'span', marks: [], text: TOUR7[l] }] });
}
tx.patch(T7, (p) => p.ifRevisionId(d7._rev).set({ body }));
touched.push(T8, T7);
console.log(`${T8}: worthKnowing ×3 · ${T7}: body ${body.map((b) => b._key).join('/')}`);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, touched, 'before-siwa-bahariya-road');
await tx.commit();
console.log('APPLIED', touched.length, 'documents');
