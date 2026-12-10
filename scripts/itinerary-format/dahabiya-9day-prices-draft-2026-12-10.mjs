/**
 * 9-day Dahabiya Nile Cruise, Luxor to Aswan (owner, 10 Dec 2026): prices per boat and the guide wording, as a
 * Sanity DRAFT of tour.dahabiya-nile-cruise-luxor-to-aswan (the live page, still noindex, is untouched until
 * the owner publishes). Prices: review/dahabiya-9day-pricing-2026-12-10.md (Autoura rates + 30%, EU boat
 * rates, the boat's own guide on days 3–7: owner, 10 Dec). From = 8 people on the El Nil.
 *   node --env-file=.env scripts/itinerary-format/dahabiya-9day-prices-draft-2026-12-10.mjs [--draft]
 */
import { createClient } from '@sanity/client';

const ID = 'tour.dahabiya-nile-cruise-luxor-to-aswan';
const LANGS = ['en', 'es', 'ja'];
// [EN name, JA name, sails, EN price for 8 people]
const BOATS = [
  ['El Nil', 'エル・ニル', 'mon', 3269], ['Malouka', 'マルーカ', 'mon', 3870], ['Meroe', 'メロエ', 'tue', 4110],
  ['Agatha', 'アガサ', 'tue', 4422], ['Adelaïde', 'アデライード', 'mon', 4920], ['Roman', 'ローマン', 'tue', 5664],
  ['Dendera', 'デンデラ', 'tue', 5716], ['Poppee', 'ポッペ', 'mon', 6031], ['Najafa', 'ナジャファ', 'mon', 6236],
];
const SAILS = { mon: { en: 'Sails on Mondays', es: 'Sale los lunes', ja: '月曜日出発' }, tue: { en: 'Sails on Tuesdays', es: 'Sale los martes', ja: '火曜日出発' } };
const BANDS = { en: [3528, 3372, 3302, 3269], es: [3572, 3394, 3317, 3280], ja: [3639, 3427, 3339, 3296] }; // El Nil, for 2/4/6/8
const NOTE = {
  en: 'Each boat’s price is per person for a group of 8, sharing a double cabin. Smaller groups pay more per person: the table shows this for the El Nil, and every boat rises by the same amounts. Single travellers pay 1.9 times the per-person rate; children under 6 pay half.',
  es: 'El precio de cada barco es por persona para un grupo de 8, en camarote doble compartido. Los grupos más pequeños pagan más por persona: la tabla lo muestra para el El Nil, y todos los barcos suben en la misma cantidad. Quien viaja solo paga 1,9 veces la tarifa por persona; los menores de 6 años pagan la mitad.',
  ja: '各船の料金は、8名様のグループでダブルキャビンを2名で利用した場合のお一人様料金です。人数が少ないほどお一人様の料金は上がります。表はエル・ニルの例で、どの船も同じ額だけ上がります。お一人でのご参加は1名様料金の1.9倍、6歳未満のお子様は半額です。',
};
const GUIDE_IN = {
  en: ['A licensed Egyptologist guide in your language (English, Spanish or Japanese) at every site', 'A licensed Egyptologist guide in your language (English, Spanish or Japanese) in Luxor and Aswan, and the dahabiya’s own guide on the river, days 3 to 7 (usually English-speaking)'],
  es: ['Un egiptólogo con licencia en tu idioma (español) en cada lugar', 'Un egiptólogo con licencia en tu idioma (español) en Luxor y Asuán, y el guía de la propia dahabiya en el río, del día 3 al día 7 (suele hablar inglés)'],
  ja: ['全見学地で、日本語を話す公認エジプト学ガイド', 'ルクソールとアスワンでは日本語を話す公認エジプト学ガイド、3日目から7日目の船上ではダハビーヤ専属のガイド（通常は英語）'],
};
const GUIDE_STAY = {
  en: ['your own licensed Egyptologist in your language at every site, and private vehicles for transfers on land.', 'in Luxor and Aswan, your own licensed Egyptologist in your language; on the river, from day 3 to day 7, the dahabiya’s own guide, who usually speaks English. Private vehicles for transfers on land.'],
  es: ['tu propio egiptólogo con licencia, en tu idioma, en cada lugar, y vehículos privados para los traslados en tierra.', 'en Luxor y Asuán, tu propio egiptólogo con licencia, en tu idioma; en el río, del día 3 al día 7, el guía de la propia dahabiya, que suele hablar inglés. Vehículos privados para los traslados en tierra.'],
  ja: ['ご希望の言語を話す公認エジプト学ガイドが全見学地でご案内し、陸上の移動は専用車です。', 'ルクソールとアスワンでは、ご希望の言語を話す公認エジプト学ガイドがご案内します。3日目から7日目の船上では、ダハビーヤ専属のガイド（通常は英語）がご案内します。陸上の移動は専用車です。'],
};

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const d = await c.getDocument(ID);
if (!d) throw new Error(`${ID} missing`);
if (await c.getDocument(`drafts.${ID}`)) throw new Error(`drafts.${ID} exists: handle it first`);
const norm = (s) => s.replace(/[’']/g, "'");
let hits = 0;
const inclusions = d.inclusions.map((r) => (norm(r.text) === norm(GUIDE_IN[r.lang][0]) ? (hits++, { ...r, text: GUIDE_IN[r.lang][1] }) : r));
const itineraryIntro = d.itineraryIntro.map((x) => ({ ...x, stayRows: x.stayRows.map((r) => (norm(r.text) === norm(GUIDE_STAY[x.lang][0]) ? (hits++, { ...r, text: GUIDE_STAY[x.lang][1] }) : r)) }));
if (hits !== 6) throw new Error(`guide wording: ${hits}/6 rows matched`);
const ia = (type, m) => LANGS.map((l) => ({ _key: l, _type: type, value: m[l] }));
const set = {
  inclusions, itineraryIntro,
  priceFrom: BANDS.en[3],
  guideLanguagePrices: { _type: 'object', es: BANDS.es[3], ja: BANDS.ja[3] },
  groupPrices: LANGS.map((lang) => ({ _key: lang, _type: 'groupPriceLang', lang, bands: [2, 4, 6, 8].map((n, i) => ({ _key: `p${n}`, _type: 'groupPriceBand', minPax: n, maxPax: n, perPerson: BANDS[lang][i] })) })),
  groupPricesSource: 'Autoura rates, plan from the page, El Nil, EU boat rate, boat guide on days 3–7 · priced 2026-12-10',
  priceTiers: BOATS.map(([en, ja, day, price]) => ({ _key: en.toLowerCase().replace(/[^a-z]/g, ''), _type: 'object', name: ia('internationalizedArrayStringValue', { en, es: en, ja }), sub: ia('internationalizedArrayStringValue', SAILS[day]), price, unit: ia('internationalizedArrayStringValue', { en: 'per person', es: 'por persona', ja: '（お一人様）' }) })),
  priceNote: ia('internationalizedArrayTextValue', NOTE),
};
for (const t of set.priceTiers) console.log(`${t.name[0].value.padEnd(10)} ${t.sub[0].value.padEnd(18)} €${t.price}`);
console.log('From', set.priceFrom, 'ES', BANDS.es[3], 'JA', BANDS.ja[3], '· guide rows changed', hits, '· noIndex kept:', d.seo?.noIndex);
if (!process.argv.includes('--draft')) { console.log('dry run'); process.exit(0); }
const { _rev, _updatedAt, _createdAt, ...rest } = d;
await c.createOrReplace({ ...rest, ...set, _id: `drafts.${ID}` });
console.log(`DRAFT written: drafts.${ID} (live page unchanged)`);
