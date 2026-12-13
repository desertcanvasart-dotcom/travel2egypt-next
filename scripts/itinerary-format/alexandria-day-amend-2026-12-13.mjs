/**
 * Owner, 13 Dec 2026 ("Apply, From €55"): Alexandria Full-Day Private Tour (wp-page-87309) without the Bibliotheca,
 * Qaitbey seen from outside, Bibliotheca hero swapped for Pompey's Pillar, and one Serapeum/Pompey's Pillar ticket:
 * Autoura T2E-DT-ALX-01 prices of 6 Dec (review/autoura-prices-lunch-standard-2026-12-06.json, t2e-wt-daytours-a)
 * minus EGP 200 × 0.01706 × 1.3 per person, rounded up. Copy per review/alexandria-day-tour-amend-2026-12-13.md.
 *   node --env-file=.env scripts/itinerary-format/alexandria-day-amend-2026-12-13.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const ID = 'wp-page-87309', HERO_FROM = 'tour.cairo-alexandria-city-break-5-days';
const RAW = { en: [142.62, 93.65, 81.79, 72.51, 66.95, 63.24, 60.59, 58.6], es: [164.94, 104.81, 89.23, 78.09, 71.41, 66.95, 63.77, 61.39], ja: [198.4, 121.54, 100.38, 86.46, 78.1, 72.53, 68.55, 65.57] };
const LESS = 200 * 0.01706 * 1.3;
const P = Object.fromEntries(Object.entries(RAW).map(([l, a]) => [l, a.map((v) => Math.ceil(Math.round((v - LESS) * 100) / 100))]));
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const fail = (m) => { throw new Error(m); };
const sub = (o, k, a, b, label) => { if (!o?.[k]?.includes(a)) fail(`${label}: not found: ${a.slice(0, 40)}`); o[k] = o[k].replace(a, b); };
const i18n = (arr, l) => arr.find((x) => x._key === l) || fail(`i18n ${l}`);

const d = await c.getDocument(ID);
if (await c.getDocument(`drafts.${ID}`)) fail('draft exists');
const L = ['en', 'es', 'ja'];
const intro = (l) => d.dayTourIntro.find((x) => x.lang === l);
const T = { en: 'Alexandria Full-Day Private Tour: Catacombs, the Roman Theatre, the Greco-Roman Museum, Pompey’s Pillar & Qaitbey', es: 'Alejandría en un día, en privado: catacumbas, teatro romano, Museo Grecorromano, Columna de Pompeyo y Qaitbay', ja: 'アレクサンドリア終日プライベートツアー：カタコンベ、ローマ劇場、グレコ・ローマン博物館、ポンペイの柱、カーイトベイ' };
for (const l of L) i18n(d.title, l).value = T[l];
sub(intro('en'), 'opening', 'from the catacombs to the modern Bibliotheca', 'from the catacombs to the harbour fort of Qaitbey', 'op en');
sub(intro('es'), 'opening', 'de las catacumbas a la moderna Biblioteca Alejandrina', 'de las catacumbas a la fortaleza de Qaitbay en el puerto', 'op es');
sub(intro('ja'), 'opening', 'カタコンベから現代のアレクサンドリア図書館まで', 'カタコンベから港に建つカーイトベイの要塞まで', 'op ja');
sub(intro('en'), 'whyThisOrder', 'the Bibliotheca Alexandrina, Qaitbey on the harbour', 'Qaitbey on the harbour, seen from outside', 'why en');
sub(intro('es'), 'whyThisOrder', 'la Biblioteca Alejandrina, Qaitbay en el puerto', 'Qaitbay en el puerto, vista desde fuera', 'why es');
sub(intro('ja'), 'whyThisOrder', 'アレクサンドリア図書館、港に建つカーイトベイ', '港に建つカーイトベイ（外観）', 'why ja');
const HEAD = { en: 'The Serapeum, the harbour and the Corniche', es: 'El Serapeo, el puerto y la Corniche', ja: 'セラペウム、港、コルニッシュ通り' };
const QT = { en: 'Qaitbey Citadel, from outside', es: 'La Ciudadela de Qaitbay, desde fuera', ja: 'カーイトベイの要塞（外観）' };
const QOLD = { en: 'You go inside the fortress, through its halls and up to the ramparts, with the Mediterranean on three sides.', es: 'Entras en la fortaleza, recorres sus salas y subes a las murallas, con el Mediterráneo a tres lados.', ja: '要塞の内部に入り、広間を抜けて城壁の上へ。三方を地中海に囲まれています。' };
const QNEW = { en: 'You see the fortress from outside, from the harbour road and the sea wall, with the Mediterranean on three sides; going inside isn’t part of the day.', es: 'La fortaleza se ve desde fuera, desde la carretera del puerto y el malecón, con el Mediterráneo a tres lados; la visita no incluye entrar.', ja: '要塞は港沿いの道と防波堤から外観を眺めます。三方を地中海に囲まれています。内部の見学は含まれません。' };
for (const l of L) {
  const t = d.dayTimeline.find((x) => x._key === `dt-${l}-3`) || fail(`tl ${l}`);
  t.periodLabel = HEAD[l];
  const n = t.stops.length; t.stops = t.stops.filter((s) => s._key !== 's3-2'); if (t.stops.length !== n - 1) fail(`bib stop ${l}`);
  const q = t.stops.find((s) => s._key === 's3-3'); q.title = QT[l]; sub(q, 'text', QOLD[l], QNEW[l], `q ${l}`);
}
// essay paragraph (shown)
const blk = (l, k) => d.body.find((b) => b._key === l).value.find((x) => x._key === k) || fail(`blk ${l}`);
const ch = (b, k) => b.children.find((x) => x._key === k) || fail(`child ${k}`);
let b = blk('en', '000000000035'); sub(ch(b, '000000000032'), 'text', 'and into ', 'and to ', 'ess en1');
sub(ch(b, '000000000034'), 'text', 'You go inside, through its halls and up to the ramparts, with the Mediterranean behind and the city stretching east along the shore.', 'You see it from outside, from the harbour road, with the Mediterranean behind it and the city stretching east along the shore.', 'ess en2');
b = blk('es', '000000000037'); sub(ch(b, '000000000034'), 'text', 'y entra en la ', 'y llega a la ', 'ess es1');
sub(ch(b, '000000000036'), 'text', 'Entras en la fortaleza, recorres sus salas y subes a las murallas, con el Mediterráneo de fondo', 'La fortaleza se ve desde fuera, desde la carretera del puerto, con el Mediterráneo de fondo', 'ess es2');
b = blk('ja', '00000000003a'); sub(ch(b, '000000000039'), 'text', 'の中へ入ります。', 'を外から眺めます。', 'ess ja1');
sub(ch(b, '000000000039'), 'text', '要塞の中に入り、広間を抜けて城壁の上へ。背後に', '港沿いの道から外観を眺めると、背後に', 'ess ja2');
const INC = { en: 'Entrance to the catacombs, Kom El Dikka, the Greco-Roman Museum and Pompey’s Pillar', es: 'Entrada a las catacumbas, Kom el-Dikka, el Museo Grecorromano y la Columna de Pompeyo', ja: 'カタコンベ、コム・エル・ディッカ、グレコ・ローマン博物館、ポンペイの柱の入場料' };
for (const l of L) (d.inclusions.find((x) => x._key === `afin4-${l}`) || fail('inc')).text = INC[l];
const EXC = { en: 'Going inside Qaitbey Citadel: the day sees it from outside', es: 'Entrar en la Ciudadela de Qaitbay: el día la ve desde fuera', ja: 'カーイトベイの要塞内部の見学（外観のみご覧いただきます）' };
for (const l of L) { const i = d.exclusions.findIndex((x) => x._key === `afout2-${l}`); d.exclusions.splice(i + 1, 0, { _key: `afout3-${l}`, _type: 'productFact', lang: l, needsReview: false, source: 'Owner, 13 Dec 2026: Qaitbey from outside', text: EXC[l] }); }
sub(i18n(d.conciergeNote, 'en'), 'value', 'Six stops make a full day, and Alexandria rewards lingering — the Catacombs and the Citadel each ask', 'It’s a full day, and Alexandria rewards lingering: the Catacombs and the Greco-Roman Museum each ask', 'cn en');
sub(i18n(d.conciergeNote, 'es'), 'value', 'Seis paradas llenan bien el día, y Alejandría premia la calma — las Catacumbas y la Ciudadela piden', 'Es un día completo, y Alejandría premia la calma: las Catacumbas y el Museo Grecorromano piden', 'cn es');
sub(i18n(d.conciergeNote, 'ja'), 'value', '六か所を巡る一日は充実していますが、', '見どころの多い一日ですが、', 'cn ja1');
sub(i18n(d.conciergeNote, 'ja'), 'value', 'カタコンベも要塞も', 'カタコンベもグレコ・ローマン博物館も', 'cn ja2');
const CU = { en: 'Drop a stop to give the catacombs or the Greco-Roman Museum more time', es: 'Quita una parada para dar más tiempo a las catacumbas o al Museo Grecorromano', ja: '見学地をひとつ減らし、カタコンベやグレコ・ローマン博物館にもっと時間をかける' };
for (const l of L) (d.customisationOptions.find((x) => x._key === `afopt1-${l}`) || fail('cust')).text = CU[l];
sub(i18n(d.shapeOfDay.where, 'en'), 'value', 'Qaitbay Citadel', 'Qaitbay Citadel (outside)', 'where');
i18n(d.shapeOfDay.character, 'en').value = 'Fully private · own licensed Egyptologist · air-conditioned vehicle · a full city day with a proper sit-down lunch · no minimum age';
i18n(d.shapeOfDay.character, 'ja').value = 'プライベート · ライセンスを持つエジプト学ガイド · 冷房付き車両 · 年齢制限なし';
// hero
const src = await c.getDocument(HERO_FROM);
if (!/Pompey/.test(src.heroImage.alt.find((a) => a._key === 'en').value)) fail('hero source changed');
const hero = JSON.parse(JSON.stringify(src.heroImage));
// price
const groupPrices = L.map((l) => ({ _key: l, _type: 'groupPriceLang', lang: l, bands: P[l].map((v, i) => ({ _key: `p${i + 1}`, _type: 'groupPriceBand', minPax: i + 1, maxPax: i + 1, perPerson: v })) }));
const keyOf = d.groupPrices.find((g) => g.lang === 'en');
if (keyOf?.bands?.[0]?._type && keyOf.bands[0]._type !== 'groupPriceBand') fail('band type differs: ' + keyOf.bands[0]._type);
const set = { title: d.title, dayTourIntro: d.dayTourIntro, dayTimeline: d.dayTimeline, body: d.body, inclusions: d.inclusions, exclusions: d.exclusions, conciergeNote: d.conciergeNote, customisationOptions: d.customisationOptions, shapeOfDay: d.shapeOfDay, heroImage: hero,
  priceFrom: P.en[7], guideLanguagePrices: { _type: 'object', es: P.es[7], ja: P.ja[7] }, groupPrices, groupPricesSource: 'T2E-DT-ALX-01 · synced 2026-12-06, one Serapeum/Pompey’s Pillar ticket (owner, 13 Dec 2026)' };
console.log('prices', JSON.stringify(P), '| hero alt:', hero.alt.find((a) => a._key === 'en').value);
console.log('old bands en', JSON.stringify(keyOf.bands.map((x) => [x.minPax, x.maxPax, x.perPerson])));
if (!process.argv.includes('--apply')) { console.log('dry run OK'); process.exit(0); }
await writeRollback(c, [ID], 'before-alexandria-day-amend');
await c.patch(ID).ifRevisionId(d._rev).set(set).commit();
console.log('APPLIED');
