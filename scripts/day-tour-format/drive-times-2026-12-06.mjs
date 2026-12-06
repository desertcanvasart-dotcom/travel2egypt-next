/**
 * Drive times brought in line with the times the owner confirmed on 6 Dec 2026 (EN/ES/JA):
 * Luxor–Hurghada, Luxor–Marsa Alam, Aswan–Marsa Alam 4–5 h; Aswan–Abu Simbel 3.5 h; Luxor–Aswan 4 h;
 * Sharm–St Catherine 3 h; Dahab–St Catherine 2 h. Text only, no price, duration or pickup field.
 * An open draft of the same page gets the same change, so publishing it later does not bring the old time back.
 *   node --env-file=<.env> scripts/day-tour-format/drive-times-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

export const EDITS = {
  'wp-page-102370': {
    en: [['for the three-hour drive south', 'for the drive south, about three and a half hours'], ['about three hours’ drive each way', 'about three and a half hours’ drive each way'], ['cuts the Abu Simbel drive to about three hours', 'cuts the Abu Simbel drive to about three and a half hours']],
    es: [['para las tres horas de trayecto hacia el sur', 'para las tres horas y media de trayecto hacia el sur'], ['unas tres horas de trayecto en cada sentido', 'unas tres horas y media de trayecto en cada sentido'], ['el trayecto a Abu Simbel a unas tres horas, da', 'el trayecto a Abu Simbel a unas tres horas y media, da']],
    ja: [['南へ約3時間のドライブ', '南へ約3時間半のドライブ'], ['片道約3時間のドライブ', '片道約3時間半のドライブ'], ['移動が約3時間に短く', '移動が約3時間半に短く']],
  },
  'tour.abu-simble-by-plane-from-aswan': {
    en: [['takes around three hours each way', 'takes around three and a half hours each way'], ['three hours or more each way', 'about three and a half hours each way']],
    es: [['dura cerca de tres horas en cada sentido', 'dura unas tres horas y media en cada sentido'], ['tres horas o más en cada sentido', 'unas tres horas y media en cada sentido']],
    ja: [['片道およそ3時間を', '片道およそ3時間半を'], ['片道3時間以上かかります', '片道約3時間半かかります']],
  },
  'wp-page-57810': {
    en: [['takes around three and a half to four hours each way', 'takes around three and a half hours each way']],
    es: [['dura entre tres horas y media y cuatro horas en cada sentido', 'dura unas tres horas y media en cada sentido']],
    ja: [['片道約3時間半〜4時間', '片道約3時間半']],
  },
  'wp-page-57815': {
    en: [['rather than three hours away in Aswan', 'rather than three and a half hours away in Aswan']],
    es: [['en lugar de a tres horas en Asuán', 'en lugar de a tres horas y media, en Asuán']],
    ja: [['アスワンから3時間離れた', 'アスワンから3時間半離れた']],
  },
  'wp-page-60207': {
    en: [[' takes around three hours. It’s a scenic route', ' takes four to five hours. It’s a scenic route'], ['about 3-4 hours by car', 'about 4–5 hours by car']],
    es: [[' a Luxor dura unas tres horas.', ' a Luxor dura de cuatro a cinco horas.'], ['unas 3-4 horas en coche', 'unas 4–5 horas en coche']],
    ja: [['ルクソールまでは約3時間の道のり', 'ルクソールまでは約4〜5時間の道のり'], ['車で約3～4時間', '車で約4〜5時間']],
  },
  'wp-page-59208': {
    en: [['around three to four hours along the east bank', 'around four hours along the east bank']],
    es: [['entre tres y cuatro horas por la orilla oriental', 'unas cuatro horas por la orilla oriental']],
    ja: [['通っておよそ3〜4時間で', '通っておよそ4時間で']],
  },
  'guideArticle.dahab.tours-in-dahab': {
    en: [['drive to Saint Catherine (around an hour and a half)', 'drive to Saint Catherine (around two hours)']],
    es: [['traslado a Santa Catalina (aproximadamente 1,5 horas)', 'traslado a Santa Catalina (aproximadamente 2 horas)']],
    ja: [['聖カタリーナへ向かい（約1時間半）', '聖カタリーナへ向かい（約2時間）']],
  },
  'wp-page-58925': {
    en: [['roughly 3.5 to 4 hours by road; Dahab is around 4.5 to 5 hours', 'roughly 3 hours by road; Dahab is around 2 hours']],
    es: [['a unas 3,5-4 h por carretera; Dahab, a unas 4,5-5 h', 'a unas 3 h por carretera; Dahab, a unas 2 h']],
    ja: [['車で約3時間半〜4時間、ダハブからは約2〜3時間', '車で約3時間、ダハブからは約2時間']],
  },
  'tour.mount-sinai-sunrise-trek-group-day-tour': {
    en: [['about two and a half hours from Sharm El Sheikh, less from Dahab', 'about three hours from Sharm El Sheikh, about two from Dahab']],
    es: [['unas dos horas y media desde Sharm el-Sheij, menos desde Dahab', 'unas tres horas desde Sharm el-Sheij, unas dos desde Dahab']],
    ja: [['約2時間半、ダハブからはそれより短い道のり', '約3時間、ダハブからは約2時間の道のり']],
  },
  'tour.mount-sinai-and-st-catherine-full-day-tour-from-sharm': {
    en: [['about two and a half to three hours, with', 'about three hours, with']],
    es: [['de unas dos horas y media a tres, con', 'de unas tres horas, con']],
    ja: [['約2時間半〜3時間の道のり', '約3時間の道のり']],
  },
  'tour.11-day-egypt-group-tour-cairo-red-sea-nile': {
    en: [['to Luxor, about three and a half to four hours', 'to Luxor, four to five hours']],
    es: [['hasta Luxor, unas tres horas y media o cuatro', 'hasta Luxor, de cuatro a cinco horas']],
    ja: [['約3時間半から4時間で', '4〜5時間で']],
  },
  'tour.luxor-day-tour-from-hurghadafull-day': {
    en: [['Luxor is about four hours from Hurghada each way', 'Luxor is four to five hours from Hurghada each way'], ['About four hours east across the desert', 'Four to five hours east across the desert'], ['with eight of them on the road', 'with eight to ten of them on the road'], ['(roughly 4 hours each way)', '(4–5 hours each way)']],
    es: [['Luxor está a unas cuatro horas de Hurghada', 'Luxor está a entre cuatro y cinco horas de Hurghada'], ['Unas cuatro horas hacia el este', 'De cuatro a cinco horas hacia el este'], ['ocho de ellas en la carretera', 'entre ocho y diez de ellas en la carretera'], ['con un trayecto de unas 4 horas en cada sentido', 'con un trayecto de 4–5 horas en cada sentido']],
    ja: [['フルガダから片道約4時間', 'フルガダから片道4〜5時間'], ['砂漠を東へ約4時間走り', '砂漠を東へ4〜5時間走り'], ['そのうち8時間は移動です', 'そのうち8〜10時間は移動です']],
  },
  'wp-page-113004': {
    en: [['takes three to four hours across the Eastern Desert', 'takes four to five hours across the Eastern Desert']],
    es: [['dura de tres a cuatro horas por el desierto oriental', 'dura de cuatro a cinco horas por el desierto oriental']],
    ja: [['東部砂漠を越えて3〜4時間', '東部砂漠を越えて4〜5時間']],
  },
  'wp-page-86836': {
    en: [['to Hurghada, about three hours', 'to Hurghada, four to five hours']],
    es: [['hasta Hurghada, unas tres horas', 'hasta Hurghada, de cuatro a cinco horas']],
    ja: [['約3時間で、オールインクルーシブ', '4〜5時間で、オールインクルーシブ']],
  },
  'tour.10-day-egypt-group-tour-cairo-nile-red-sea': {
    en: [['Then about four hours across the Eastern Desert', 'Then four to five hours across the Eastern Desert'], ['then about four hours by road', 'then four to five hours by road']],
    es: [['Después, unas cuatro horas por el Desierto Oriental', 'Después, de cuatro a cinco horas por el Desierto Oriental'], ['después unas cuatro horas por carretera', 'después, entre cuatro y cinco horas por carretera']],
    ja: [['東方砂漠を約4時間かけて', '東方砂漠を4〜5時間かけて'], ['そのあと陸路で約4時間', 'そのあと陸路で4〜5時間']],
  },
  'tour.12-day-egypt-group-tour-cairo-dahabiya-red-sea': {
    en: [['Then about four hours across the Eastern Desert', 'Then four to five hours across the Eastern Desert']],
    es: [['Después, unas cuatro horas por el Desierto Oriental', 'Después, de cuatro a cinco horas por el Desierto Oriental']],
    ja: [['東方砂漠を約4時間かけて', '東方砂漠を4〜5時間かけて']],
  },
  'wp-page-86844': {
    en: [['to Hurghada, about three hours', 'to Hurghada, four to five hours'], ['Hurghada is three hours from Luxor by road', 'Hurghada is four to five hours from Luxor by road']],
    es: [['hasta Hurghada, unas tres horas', 'hasta Hurghada, de cuatro a cinco horas'], ['Hurghada está a tres horas de Luxor', 'Hurghada está a entre cuatro y cinco horas de Luxor']],
    ja: [['東部砂漠を越えて約3時間で', '東部砂漠を越えて4〜5時間で'], ['ルクソールから車で3時間なので', 'ルクソールから車で4〜5時間なので']],
  },
  'wp-page-86875': {
    en: [['all-inclusive resort, about three hours', 'all-inclusive resort, four to five hours']],
    es: [['tu resort todo incluido, unas tres horas', 'tu resort todo incluido, de cuatro a cinco horas']],
    ja: [['約3時間です。', '4〜5時間です。']],
  },
  'wp-page-88561': {
    en: [['to the Nile Valley in about four hours', 'to the Nile Valley in four to five hours']],
    es: [['al valle del Nilo en unas cuatro horas', 'al valle del Nilo en cuatro o cinco horas']],
    ja: [['紅海からナイル渓谷まで、約4時間', '紅海からナイル渓谷まで、4〜5時間']],
  },
  'tour.private-tour-transfer-from-luxor-to-hurghada-by-bus': {
    en: [['to the Red Sea in about four hours', 'to the Red Sea in four to five hours'], ['in roughly four hours, you cross', 'in four to five hours, you cross'], ['that four hours is four hours:', 'that four to five hours is a long time in a car:']],
    es: [['al mar Rojo en unas cuatro horas', 'al mar Rojo en cuatro o cinco horas'], ['en aproximadamente cuatro horas, se atraviesa', 'en cuatro o cinco horas, se atraviesa'], ['que cuatro horas son cuatro horas:', 'que cuatro o cinco horas de coche son muchas:']],
    ja: [['ナイル渓谷から紅海まで、約四時間', 'ナイル渓谷から紅海まで、4〜5時間'], ['およそ4時間で、上エジプト', '4〜5時間で、上エジプト'], ['4時間は4時間です', '車での4〜5時間は長い道のりです']],
  },
  'wp-page-58859': {
    en: [['lies just four hours south by road', 'lies four to five hours south by road']],
    es: [['a solo cuatro horas al sur por carretera', 'a entre cuatro y cinco horas al sur por carretera']],
    ja: [['ルクソールまでは車で約4時間', 'ルクソールまでは車で4〜5時間']],
  },
};

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const tx = c.transaction();
const touched = [];
let problems = 0;
for (const [id, langs] of Object.entries(EDITS)) for (const docId of [id, `drafts.${id}`]) {
  const d = await c.getDocument(docId);
  if (!d) { if (docId === id) throw new Error(`${id} missing`); continue; }
  const hits = new Map();
  const walk = (v, key) => {
    if (typeof v === 'string') {
      let s = v;
      for (const pairs of Object.values(langs)) for (const [a, b] of pairs) if (s.includes(a)) { s = s.replaceAll(a, b); hits.set(a, [...(hits.get(a) ?? []), key]); }
      return s;
    }
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k.startsWith('_') ? x : walk(x, key)]));
    return v;
  };
  const set = {};
  for (const [k, v] of Object.entries(d)) if (!/^(_|migration$|slug$)/.test(k)) { const n = walk(v, k); if (JSON.stringify(n) !== JSON.stringify(v)) set[k] = n; }
  console.log(`\n${docId}: ${Object.keys(set).join(', ') || 'NOTHING'}`);
  for (const [l, pairs] of Object.entries(langs)) for (const [a, b] of pairs) {
    if (!hits.has(a)) { if (docId === id) problems++; console.log(`  ${l} NOT FOUND: ${a}`); }
    else if (docId === id) console.log(`  ${l} ${hits.get(a).join('+')}: ${a} → ${b}`);
  }
  if (Object.keys(set).length) { touched.push(docId); tx.patch(docId, (p) => p.ifRevisionId(d._rev).set(set)); }
}
if (problems) throw new Error(`${problems} texts not found`);
if (!process.argv.includes('--apply')) { console.log('\ndry run'); process.exit(0); }
await writeRollback(c, touched, 'before-drive-times');
await tx.commit();
console.log('APPLIED', touched.length);
