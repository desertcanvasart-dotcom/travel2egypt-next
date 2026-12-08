/**
 * Cairo dinner cruise (owner, 7 Dec 2026): the Nile Maxim is an open salad buffet plus a main course chosen from
 * fish, meat, chicken or vegetarian, cooked as the guest prefers (the page said "set menu"). Prices for 1–8 people:
 * Nile Pharaoh = groupPrices and From (Autoura T2E-DT-CAI-19); Nile Maxim = eight priceTiers rows in the panel.
 * No guide on this tour, so one price in every language.
 *   node --env-file=<.env> scripts/day-tour-format/dinner-cruise-maxim-prices-2026-12-07.mjs [--draft | --apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const ID = 'tour.cairo-dinner-cruise-with-belly-dancing-show';
const PHARAOH = [88, 70, 67, 63, 61, 60, 59, 58];
const MAXIM = [107, 90, 87, 83, 81, 80, 79, 78];
export const WORDS = [
  // EN
  ['The Nile Maxim: a set menu. A served dinner, course by course, at your table.', 'The Nile Maxim: a salad buffet and a main course of your choice. Help yourself to the salad buffet as often as you like. Then choose your main course: fish, meat, chicken or vegetarian, cooked the way you prefer.'],
  ['Set-menu dinner on the Nile Maxim', 'Salad buffet and a main course of your choice on the Nile Maxim'],
  ['a set menu on the Nile Maxim', 'a salad buffet and a main course of your choice on the Nile Maxim'],
  ['the set menu on the Nile Maxim', 'the salad buffet and main course on the Nile Maxim'],
  ['buffet dinner, belly-dancing', 'dinner, belly-dancing'],
  // ES
  ['El Nile Maxim: menú. Una cena servida en la mesa, plato a plato.', 'El Nile Maxim: bufé de ensaladas y un plato principal a tu elección. Sírvete del bufé de ensaladas tantas veces como quieras. Después, elige el plato principal: pescado, carne, pollo o vegetariano, cocinado a tu gusto.'],
  ['Cena de menú en el Nile Maxim', 'Bufé de ensaladas y un plato principal a tu elección en el Nile Maxim'],
  ['el menú en el Nile Maxim', 'el bufé de ensaladas con plato principal en el Nile Maxim'],
  ['menú en el Nile Maxim', 'bufé de ensaladas y un plato principal a tu elección en el Nile Maxim'],
  ['a bordo del Nilo: bufé, banda', 'a bordo del Nilo: cena, banda'],
  // JA
  ['ナイルに浮かぶ一夜——ビュッフェの夕食、', 'ナイルに浮かぶ一夜——夕食、'],
  ['ナイル・マキシム号：コース料理。 テーブルに一皿ずつ運ばれる、サービス付きのディナーです。', 'ナイル・マキシム号：サラダビュッフェと、お好みのメイン料理。 サラダビュッフェは何度でもご利用いただけます。メイン料理は魚、肉、鶏肉、ベジタリアンからお選びいただき、お好みの調理法でご用意します。'],
  ['ナイル・マキシム号でのコースディナー', 'ナイル・マキシム号でのサラダビュッフェとお好みのメイン料理'],
  ['ナイル・マキシム号のコース料理', 'ナイル・マキシム号のサラダビュッフェとメイン料理'],
  ['ナイル・マキシム号でのコース料理', 'ナイル・マキシム号でのサラダビュッフェとメイン料理'],
  ['ナイル・マキシム号のコースか', 'ナイル・マキシム号のサラダビュッフェとメイン料理か'],
];
const LEFT = /set[- ]menu|cena de menú|menú en el|コース料理|コースディナー|号のコース|buffet dinner,/i;

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const d = await c.getDocument(ID);
if (await c.getDocument(`drafts.${ID}`) && !process.argv.includes('--draft')) throw new Error('a draft exists: handle it first');
const changed = {};
const left = [];
const fix = (v, path) => {
  if (typeof v === 'string') {
    let s = v;
    for (const [a, b] of WORDS) s = s.replaceAll(a, b);
    if (s !== v) console.log(`\n${path}\n  - ${v}\n  + ${s}`);
    if (LEFT.test(s)) left.push(`${path}: ${s.slice(0, 260)}`);
    return s;
  }
  if (Array.isArray(v)) return v.map((x, i) => fix(x, `${path}[${x?._key ?? i}]`));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /^_|^source$|^migration/.test(k) ? x : fix(x, `${path}.${k}`)]));
  return v;
};
for (const [k, v] of Object.entries(d)) {
  if (/^_|^migration|^slug|^heroImage/.test(k)) continue;
  const n = fix(v, k);
  if (JSON.stringify(n) !== JSON.stringify(v)) changed[k] = n;
}
// The "Your price" table has one set of prices: say whose.
const NOTE = { 'dti-en': ' · “Your price” below is for the Nile Pharaoh', 'dti-es': ' · «Tu precio», más abajo, es para el Nile Pharaoh', 'dti-ja': ' · 下の「料金の目安」はナイル・ファラオ号の料金です' };
for (const x of changed.dayTourIntro) { const r = x.panelRows.find((y) => y._key === 'pr0'); r.text += NOTE[x._key]; console.log('\n+', r.text); }
const ia = (en, es, ja) => [['en', en], ['es', es], ['ja', ja]].map(([l, value]) => ({ _key: l, _type: 'internationalizedArrayStringValue', value }));
const set = {
  ...changed,
  priceFrom: Math.min(...PHARAOH),
  groupPrices: ['en', 'es', 'ja'].map((lang) => ({ _key: lang, _type: 'groupPriceLang', lang, bands: PHARAOH.map((perPerson, i) => ({ _key: `p${i + 1}`, _type: 'groupPriceBand', minPax: i + 1, maxPax: i + 1, perPerson })) })),
  groupPricesSource: 'T2E-DT-CAI-19 · synced 2026-12-07 (Nile Pharaoh)',
  priceTiers: MAXIM.map((price, i) => ({
    _key: `maxim${i + 1}`, _type: 'object',
    name: ia(`Nile Maxim, ${i + 1} ${i ? 'people' : 'person'}`, `Nile Maxim, ${i + 1} ${i ? 'personas' : 'persona'}`, `ナイル・マキシム号、${i + 1}名様`),
    price, unit: ia('per person', 'por persona', '（お一人様）'),
  })),
};
console.log('\nfields:', Object.keys(set).join(', '));
console.log('left to read:', left.length ? left : 'none');
if (process.argv.includes('--draft') && !left.length) { // preview only: the live page keeps reading the published document
  const { _rev, _updatedAt, _createdAt, guideLanguagePrices, ...rest } = d;
  await c.createOrReplace({ ...rest, ...set, _id: `drafts.${ID}` });
  console.log('DRAFT written');
  process.exit(0);
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
if (left.length) throw new Error('old wording left');
await writeRollback(c, [ID], 'before-maxim-prices');
await c.patch(ID).ifRevisionId(d._rev).set(set).unset(['guideLanguagePrices']).commit();
console.log('APPLIED');
