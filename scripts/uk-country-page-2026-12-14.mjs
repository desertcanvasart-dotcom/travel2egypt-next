/**
 * UK country page (audit, 14 Dec 2026: the "Egypt from the UK" article had no
 * country page, unlike the USA and Canada ones). Creates the theme and the
 * English tourLanding on the pattern of the Canada page, and puts a link on
 * words the UK article already has. Facts come from that article and from the
 * owner's peak-season rule. Production dataset; snapshot first.
 *   node scripts/uk-country-page-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const APPLY = process.argv.includes('--apply');
const TOKEN = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN;
const API = 'https://ufallvd2.api.sanity.io/v2024-05-23/data';
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const q = async (groq) => {
  const url = `${API}/query/production?perspective=published&query=${encodeURIComponent(groq)}`;
  const j = await (await fetch(url, { headers: H })).json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
};
const key = () => randomBytes(6).toString('hex');
const str = (value) => [{ _key: 'en', _type: 'internationalizedArrayStringValue', value }];
const txt = (value) => [{ _key: 'en', _type: 'internationalizedArrayTextValue', value }];
const block = (text, style = 'normal') => ({
  _key: key(),
  _type: 'block',
  style,
  markDefs: [],
  children: [{ _key: key(), _type: 'span', marks: [], text }],
});

const THEME_ID = 'theme-country-uk';
const LANDING_ID = 'tourLanding.egypt-tours-from-uk';
const SLUG = 'egypt-tours-from-uk';
const ARTICLE_ID = 'wp-post-155175-en';
const PHRASE = 'history first, sea-rest last';

// Shortest first; several end on the Red Sea (the article's advice for UK trips).
const TOURS = [
  'the-pearl-of-red-sea-hurghada',
  '8-days-egypt-panorama-tour',
  'cairo-and-nile-cruise-tour',
  'cairo-and-nile-cruise-8-day-family-package',
  '9-days-egypt-prestigious-vacation',
  'dahabiya-nile-cruise-luxor-to-aswan',
  '10-day-egypt-cairo-alexandria-luxor-aswan',
  '10-days-nile-dreamer-tour-experience',
  'the-egypt-royal-vacation-tour',
  '11-day-the-splendor-of-egypt-tour',
  '11-day-cairo-and-nile-cruise-round-trip',
  '13-day-egypt-nile-sinai-and-red-sea',
  '14-day-egypt-luxury-family-holiday',
  '14-night-nile-cruise-and-hurghada-stay',
];

const INTRO = [
  block('Planning the trip from the UK', 'h2'),
  block(
    'London Heathrow has direct flights to Cairo, the natural start for the pyramids, the Grand Egyptian Museum and domestic flights on to Luxor and Aswan. In some seasons, flights from London and from regional airports such as Manchester, Birmingham, Bristol and Glasgow also run to Hurghada and Sharm el-Sheikh, which makes the Red Sea an easy last stop.',
  ),
  block(
    'Plan eight days at least for Cairo, Luxor and Aswan, and ten or more to add a Nile cruise, Abu Simbel or the Red Sea. The order that tends to work best is the sites first and the sea last: early starts at the temples are harder after a few days at the beach.',
  ),
  block(
    'October to April is the comfortable season for sightseeing, and November and February balance weather, light and crowds. December and January are popular from the UK and peak dates internationally, so book hotels, cruises and guides early.',
  ),
];

const FAQ = [
  [
    'Do UK citizens need a visa for Egypt?',
    'Yes, for any trip that includes mainland Egypt. You can buy a 30-day visa on arrival at approved airports or apply for an e-visa in advance. Your passport needs at least six months left beyond the arrival date. Rules and fees change, so check GOV.UK and Egypt’s official e-visa site before you travel.',
  ],
  [
    'Can I combine the Red Sea with Cairo and Luxor?',
    'Yes. Hurghada is about three and a half to four hours by road from Luxor, so it pairs easily with a Nile itinerary. A Sinai-only entry for a short stay in Sharm el-Sheikh does not cover Cairo, Luxor or Hurghada: if your trip includes the mainland, you need the standard visa.',
  ],
  [
    'Do prices change by season?',
    'Yes. Christmas, New Year and Easter are peak dates in Egypt. Scheduled departures on those dates usually cost 30% more, and private journeys cost more over the same dates too.',
  ],
];

const [existingTheme, existingLanding, slugTaken, tours, article, category] = await Promise.all([
  q(`*[_id=="${THEME_ID}"][0]{_id}`),
  q(`*[_id=="${LANDING_ID}"][0]{_id}`),
  q(`*[_type=="tourLanding" && _id!="${LANDING_ID}" && slug[_key=="en"][0].value.current=="${SLUG}"][0]{_id}`),
  q(`*[_type=="tour" && !(_id in path("drafts.**")) && hidden!=true && slug[_key=="en"][0].value.current in ${JSON.stringify(TOURS)}]{_id,"s":slug[_key=="en"][0].value.current}`),
  q(`*[_id=="${ARTICLE_ID}"][0]`),
  q(`*[_id=="tourCategory.private-package"][0]{_id}`),
]);
if (slugTaken) throw new Error(`slug ${SLUG} already used by ${slugTaken._id}`);
if (!category) throw new Error('private-package category missing');
if (!article) throw new Error('UK article missing');
const idOf = new Map(tours.map((t) => [t.s, t._id]));
const missing = TOURS.filter((s) => !idOf.has(s));
if (missing.length) throw new Error(`tours missing or hidden: ${missing.join(', ')}`);

const mutations = [];
if (!existingTheme) {
  mutations.push({
    create: {
      _id: THEME_ID,
      _type: 'theme',
      name: [{ _key: 'en', value: 'From the UK' }],
      slug: [{ _key: 'en', value: { _type: 'slug', current: 'country-uk' } }],
      orderRank: 200,
    },
  });
}
if (!existingLanding) {
  mutations.push({
    create: {
      _id: LANDING_ID,
      _type: 'tourLanding',
      category: { _type: 'reference', _ref: category._id },
      themeRef: { _type: 'reference', _ref: THEME_ID },
      title: str('Egypt Tours from the UK'),
      slug: [{ _key: 'en', _type: 'object', value: { _type: 'slug', current: SLUG } }],
      summary: str(
        'From the UK, Egypt is close enough for a winter week and far enough to deserve ten days. The tours here run eight to fifteen days across Cairo and the Nile, several end on the Red Sea, and all are private on any date.',
      ),
      intro: [{ _key: 'en', value: INTRO }],
      faq: FAQ.map(([question, answer], i) => ({
        _key: `faq-uk-${i + 1}`,
        _type: 'landingFaqItem',
        question: str(question),
        answer: [{ _key: 'en', value: [block(answer)] }],
      })),
      relatedTours: TOURS.map((s) => ({ _key: key(), _type: 'reference', _ref: idOf.get(s) })),
      journalRefs: [{ _key: key(), _type: 'reference', _ref: ARTICLE_ID }],
      seo: {
        metaTitle: str('Egypt Tours from the UK: Cairo, the Nile and the Red Sea, Private'),
        metaDescription: txt(
          'Egypt tours for travellers from the UK: eight to fifteen days across Cairo, Luxor, Aswan and the Nile, private on any date, with the Red Sea at the end if you want it.',
        ),
      },
    },
  });
}

// Link on words the article already has.
let snapshot = null;
if (JSON.stringify(article.body).includes(LANDING_ID)) {
  console.log('article already links to the UK page');
} else {
  const hits = article.body.filter((b) => b._type === 'block' && (b.children || []).some((c) => (c.text || '').includes(PHRASE)));
  if (hits.length !== 1) throw new Error(`phrase found in ${hits.length} blocks`);
  const b = structuredClone(hits[0]);
  const i = b.children.findIndex((c) => (c.text || '').includes(PHRASE));
  const span = b.children[i];
  if ((span.marks || []).some((m) => (b.markDefs || []).some((d) => d._key === m))) throw new Error('phrase is already inside a link');
  const at = span.text.indexOf(PHRASE);
  const markKey = key();
  b.children.splice(
    i,
    1,
    ...[
      { ...span, _key: key(), text: span.text.slice(0, at) },
      { ...span, _key: key(), text: PHRASE, marks: [...(span.marks || []), markKey] },
      { ...span, _key: key(), text: span.text.slice(at + PHRASE.length) },
    ].filter((p) => p.text.length > 0),
  );
  b.markDefs = [...(b.markDefs || []), { _key: markKey, _type: 'internalLink', reference: { _type: 'reference', _ref: LANDING_ID } }];
  if (hits[0].children.map((c) => c.text).join('') !== b.children.map((c) => c.text).join('')) throw new Error('text changed');
  snapshot = article;
  mutations.push({ patch: { id: ARTICLE_ID, ifRevisionID: article._rev, set: { [`body[_key=="${b._key}"]`]: b } } });
  console.log(`article: "${PHRASE}" → ${LANDING_ID}`);
}

console.log(`${existingTheme ? 'theme exists' : 'create theme'}; ${existingLanding ? 'page exists' : `create page with ${TOURS.length} tours`}`);
if (!APPLY) {
  console.log(`dry run, ${mutations.length} mutations; pass --apply to write`);
  process.exit(0);
}
if (!mutations.length) process.exit(0);
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/uk-country-page.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify({ created: [THEME_ID, LANDING_ID].filter((id, n) => !(n ? existingLanding : existingTheme)), article: snapshot }, null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied', out.results.length, 'transaction', out.transactionId);
