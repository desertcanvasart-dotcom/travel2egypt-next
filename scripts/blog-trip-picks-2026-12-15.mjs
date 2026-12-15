/**
 * Blog articles that all recommended the same three trips (7, 8 and 10 days)
 * get trips that match their subject (linking audit; list approved by the owner
 * 15 Dec 2026). Same picks in EN, ES and JA. The hospital article shows none.
 * Only endTours changes. Snapshots every document first.
 *   node scripts/blog-trip-picks-2026-12-15.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const API = 'https://ufallvd2.api.sanity.io/v2024-10-01/data';
const H = { Authorization: `Bearer ${process.env.SANITY_PRODUCTION_API_WRITE_TOKEN}`, 'Content-Type': 'application/json' };
const q = async (query, params = {}) => {
  const r = await fetch(`${API}/query/production?perspective=raw`, { method: 'POST', headers: H, body: JSON.stringify({ query, params }) });
  const j = await r.json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
};

const OLD = [
  'epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs',
  'cairo-and-nile-cruise-tour',
  '10-day-egypt-cairo-alexandria-luxor-aswan',
];

// EN article slug → EN tour slugs, in order.
const PICKS = {
  'alcohol-in-egypt': [
    'cairo-dinner-cruise-with-belly-dancing-show',
    'marriott-mena-house-4-days-stay',
    '5-day-river-cruise-from-luxor',
  ],
  'ancient-egyptian-kings': [
    'private-tour-pyramids-of-giza-sphinx-memphis-and-saqqara',
    'private-tour-full-day-to-grand-west-bank',
    'dendera-and-abydos-temples-from-luxor',
  ],
  'animals-in-ancient-egypt': [
    'private-tour-memphis-saqqara-and-dahshur',
    'day-tour-to-esna-edfu-kom-ombo-from-luxor',
    'minya-day-tour',
  ],
  'cinematic-guide-to-egypts-film-sites': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'day-tour-to-karnak-luxor-temples-luxor-museum',
    'abu-simbel-by-car-from-aswan',
  ],
  'cultural-travel-guides-in-egypt': [
    'the-grand-islamic-day-tour',
    'private-tour-the-grand-old-cairo-tour',
    'nubian-life-private-nubian-village-and-nile-tour-with-motor-boat',
  ],
  'discover-egypt-charm-in-february': [
    'epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs',
    'skyward-solitude-private-luxor-sunrise-hot-air-balloon-experience',
    'dahabiya-nile-cruise-luxor-to-aswan',
  ],
  'discover-the-hidden-treasures': [
    'luxor-day-tour-from-hurghadafull-day',
    'sacred-sands-unveiling-dendera-and-abydos-from-hurghada',
    'full-day-trip-to-cairo-by-plane-from-hurghada',
  ],
  'egypt-group-holidays-for-seniors': [
    'cairo-and-nile-cruise-tour',
    '11-day-cairo-and-nile-cruise-round-trip',
    '14-night-nile-cruise-and-hurghada-stay',
  ],
  'egypt-group-holidays-for-students': [
    'cairo-and-nile-cruise-tour',
    '10-days-nile-dreamer-tour-experience',
    '10-day-egypt-cairo-alexandria-luxor-aswan',
  ],
  'egypt-holidays-from-canada': [
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    '11-day-the-splendor-of-egypt-tour',
    '14-night-nile-cruise-and-hurghada-stay',
  ],
  'egypt-holidays-from-japan': [
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    '11-day-cairo-and-nile-cruise-round-trip',
    'dahabiya-nile-cruise-luxor-to-aswan',
  ],
  'egypt-holidays-from-south-africa': [
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    '11-day-the-splendor-of-egypt-tour',
    'private-tour-2-day-trip-to-bahariya-oasis',
  ],
  'egypt-holidays-from-uk': [
    'cairo-and-nile-cruise-tour',
    '8-days-egypt-panorama-tour',
    '11-day-the-splendor-of-egypt-tour',
  ],
  'egypt-in-may': [
    'cairo-and-nile-cruise-tour',
    '11-day-the-splendor-of-egypt-tour',
    'giftun-island-snorkeling-day-trip-from-hurghada',
  ],
  'egypt-scams-bargaining-tips': [
    'cairo-private-car-and-guide',
    'giza-pyramids-sultan-hassan-and-khan-el-khalili',
    'egyptian-museum-citadel-and-khan-el-khalili-bazaar',
  ],
  'egypt-transportation-tips': [
    'cairo-private-car-and-guide',
    'private-tour-transfer-from-luxor-to-aswan-by-bus',
    'private-tour-transfer-from-luxor-to-hurghada-by-bus',
  ],
  'egypt-winter-holidays': [
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    'dahabiya-nile-cruise-luxor-to-aswan',
    '14-night-nile-cruise-and-hurghada-stay',
  ],
  'egyptian-shawarma': [
    'pyramids-of-giza-and-sphinx',
    'sufi-dance-tanoura-show-in-the-wikala-of-el-ghoury',
    'cairo-private-car-and-guide',
  ],
  'enchanting-lakes-of-egypt': [
    '5-day-lake-nasser-cruise-from-aswan',
    'lake-nasser-by-small-boat-3-nights',
    'fayoum-desert-adventure',
  ],
  'explore-egypt-in-november': [
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    'private-tour-2-day-trip-to-bahariya-oasis',
    'siwa-oasis-adventure-tour',
  ],
  'exploring-egypt-in-september': [
    '11-day-the-splendor-of-egypt-tour',
    '10-day-egypt-group-tour-cairo-nile-red-sea',
    'nmec-royal-mummies-old-cairo',
  ],
  'gourmet-dining-in-egypt': [
    'cairo-dinner-cruise-with-belly-dancing-show',
    'private-tour-day-tour-to-alexandria-from-cairo',
    'nubian-life-private-nubian-village-and-nile-tour-with-motor-boat',
  ],
  'group-tours-vs-private-tours': [
    '9-day-egypt-group-tour-cairo-abu-simbel-nile',
    'cairo-and-nile-cruise-tour',
    'private-tour-full-day-to-grand-west-bank',
  ],
  'hidden-gems-of-egypt': [
    'fayoum-desert-adventure',
    'siwa-oasis-adventure-tour',
    '2-day-tour-to-al-minya-from-cairo',
  ],
  'historical-egypt-travel': [
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    '10-days-the-splendid-minya-tour',
    'dendera-and-abydos-temples-from-luxor',
  ],
  'hollywood-vs-history-egypt-in-the-movies': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'nmec-royal-mummies-old-cairo',
    'private-tour-full-day-to-grand-west-bank',
  ],
  'how-to-choose-a-sim-card-for-your-trip-to-egypt': [
    'transfer-from-cairo-airport-to-hotel',
    'gateway-to-the-past-luxor-airport-transfer',
    'hurghada-airport-transfer',
  ],
  'how-to-choose-the-right-egyptian-airport-for-your-private-flight': [
    'transfer-from-cairo-airport-to-hotel',
    'gateway-to-the-past-luxor-airport-transfer',
    'aswan-airport-transfer',
  ],
  'how-to-dress-when-visiting-egypt': [
    'the-grand-islamic-day-tour',
    'the-ultimate-luxor-day-tour',
    'giftun-island-snorkeling-day-trip-from-hurghada',
  ],
  'june-journeys-exploring-egypt-in-early-summer': [
    '8-days-egypt-panorama-tour',
    'luxor-private-car-and-guide',
    'giftun-island-snorkeling-day-trip-from-hurghada',
  ],
  'local-hospitals-in-egypt': [],
  'middle-kingdom-pharaohs': [
    'meidum-and-hawara-pyramids-from-cairo',
    'minya-day-tour',
    'day-tour-to-karnak-luxor-temples-luxor-museum',
  ],
  'must-visit-museums-in-egypt': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'nmec-royal-mummies-old-cairo',
    'day-tour-to-karnak-luxor-temples-luxor-museum',
  ],
  'october-escapes-discovering-egypt-in-autumn': [
    '10-day-egypt-group-tour-cairo-nile-red-sea',
    '11-day-the-splendor-of-egypt-tour',
    'private-tour-2-day-trip-to-bahariya-oasis',
  ],
  'personalize-your-egypt-adventure': [
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    'private-tour-memphis-saqqara-and-dahshur',
    'dahabiya-nile-cruise-luxor-to-aswan',
  ],
  'police-escorts-in-egypt': [
    'abu-simbel-by-car-from-aswan',
    'private-tour-transfer-from-luxor-to-hurghada-by-bus',
    'private-tour-2-day-trip-to-bahariya-oasis',
  ],
  'sacred-places-in-egypt-temples-mosques-and-religious-sites-to-explore': [
    'private-tour-the-grand-old-cairo-tour',
    'private-tour-karnak-temple-luxor-temple',
    'private-tour-2-days-1-night-trip-to-saint-catherine-from-cairo',
  ],
  'safety-guide-for-travelers-to-egypt': [
    'transfer-from-cairo-airport-to-hotel',
    'cairo-private-car-and-guide',
    'luxor-private-car-and-guide',
  ],
  'stunning-road-tours-across-egypt-that-american-travelers-will-love': [
    'private-tour-transfer-from-aswan-to-luxor-by-bus',
    '3-day-siwa-journey-from-alexandria',
    'private-tour-2-days-1-night-trip-to-saint-catherine-from-cairo',
  ],
  'the-best-egypt-travel-itineraries': [
    '4-day-history-culture-escape',
    'epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs',
    '11-day-the-splendor-of-egypt-tour',
  ],
  'the-evolution-of-food-in-egypt': [
    'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
    'private-tour-local-market-with-horse-carriage',
    'nubian-museum-local-market-tour-in-aswan',
  ],
  'travel-packages-from-the-usa-to-egypt': [
    'cairo-and-nile-cruise-tour',
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    '14-night-nile-cruise-and-hurghada-stay',
  ],
  'traveling-to-egypt-in-august': [
    '8-days-egypt-panorama-tour',
    'the-pearl-of-red-sea-hurghada',
    'nmec-royal-mummies-old-cairo',
  ],
  'visiting-egypt-in-july': [
    'the-pearl-of-red-sea-hurghada',
    'pyramids-of-giza-and-grand-egyptian-museum',
    'giftun-island-snorkeling-day-trip-from-hurghada',
  ],
  'wellness-and-medical-tourism-in-egypt': [
    'aswan-personalized-vacation',
    'siwa-oasis-adventure-tour',
    'the-pearl-of-red-sea-hurghada',
  ],
  'why-january-is-the-perfect-month-to-visit-egypt': [
    'epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs',
    'private-tour-2-day-trip-to-bahariya-oasis',
    '10-day-nile-and-western-desert-tour',
  ],
  'why-you-should-visit-egypt-in-april': [
    'cairo-and-nile-cruise-tour',
    '10-day-egypt-cairo-alexandria-luxor-aswan',
    '5-day-river-cruise-from-luxor',
  ],
  'wonders-of-egypt-in-march-a-spring-adventure': [
    'pyramids-of-giza-and-sphinx',
    '14-night-nile-cruise-and-hurghada-stay',
    'private-tour-2-day-trip-to-bahariya-oasis',
  ],
};

const slugs = [...new Set([...OLD, ...Object.values(PICKS).flat()])];
const tours = await q(`*[_type == "tour" && !(_id in path("drafts.**")) && hidden != true && slug[_key=="en"][0].value.current in $slugs]{_id, "s": slug[_key=="en"][0].value.current, "langs": count(slug[defined(value.current)])}`, { slugs });
const id = Object.fromEntries(tours.map((t) => [t.s, t._id]));
for (const s of slugs) if (!id[s]) throw new Error(`Tour missing or retired: ${s}`);
if (tours.length !== slugs.length || tours.some((t) => t.langs < 3)) throw new Error('A tour is duplicated or lacks a language');
const old = OLD.map((s) => id[s]).sort().join();

const docs = []; // [document, new references]
for (const [slug, picks] of Object.entries(PICKS)) {
  const en = await q(`*[_type == "article" && language == "en" && slug.current == $slug && !(_id in path("drafts.**"))]._id`, { slug });
  if (en.length !== 1) throw new Error(`${slug}: ${en.length} English articles`);
  const group = await q(`*[_id in *[_type == "translation.metadata" && !(_id in path("drafts.**")) && references($id)][0].translations[].value._ref]`, { id: en[0] });
  if (group.map((d) => d.language).sort().join() !== 'en,es,ja') throw new Error(`${slug}: languages ${group.map((d) => d.language)}`);
  for (const d of group) {
    if ((d.endTours ?? []).map((r) => r._ref).sort().join() !== old) throw new Error(`${d._id}: end tours are not the old trio, stop`);
    docs.push([d, picks.map((s, i) => ({ _type: 'reference', _ref: id[s], _key: `btp${i}` }))]);
  }
  console.log(`${slug} (${group.length}): ${picks.join(', ') || 'no trips'}`);
}
const drafts = await q('*[_id in $ids]._id', { ids: docs.map(([d]) => `drafts.${d._id}`) });
if (drafts.length) throw new Error(`Unpublished drafts exist, stop: ${drafts.join(', ')}`);
console.log(`\n${Object.keys(PICKS).length} articles, ${docs.length} documents, ${slugs.length} tours`);
if (!APPLY) { console.log('Dry run: nothing written. Add --apply.'); process.exit(0); }

mkdirSync('migration/rollback', { recursive: true });
const file = `migration/rollback/blog-trip-picks.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(docs.map(([d]) => ({ _id: d._id, _rev: d._rev, language: d.language, slug: d.slug, endTours: d.endTours })), null, 2));
const mutations = docs.map(([d, refs]) => ({
  patch: { id: d._id, ifRevisionID: d._rev, ...(refs.length ? { set: { endTours: refs } } : { unset: ['endTours'] }) },
}));
const r = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const j = await r.json();
if (!r.ok) throw new Error(JSON.stringify(j));
console.log(`Applied ${j.results.length} documents in one transaction. Snapshot: ${file}`);
