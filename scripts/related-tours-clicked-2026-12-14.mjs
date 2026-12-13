/**
 * Related tours on the tour pages that get Google clicks (GSC, 28 days to
 * 13 Dec 2026; audit of 14 Dec). Each list is rewritten by hand so the first
 * three (the page shows three) are an alternative, an upgrade or the natural
 * next step, instead of the city-wide default list. Production dataset.
 * Snapshots every doc first.
 *   node scripts/related-tours-clicked-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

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

// EN slug of the page → EN slugs of its related tours, best first.
const PICKS = {
  'cairo-private-car-and-guide': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'private-tour-memphis-saqqara-and-dahshur',
    'private-tour-the-grand-old-cairo-tour',
    'cairo-dinner-cruise-with-belly-dancing-show',
  ],
  'private-tour-2-days-1-night-trip-to-saint-catherine-from-cairo': [
    'mount-sinai-and-st-catherine-full-day-tour-from-sharm',
    '13-day-egypt-nile-sinai-and-red-sea',
    '4-day-history-culture-escape',
  ],
  'overnight-sataya-dolphin-reef-safari': [
    'sataya-reef-marsa-alam-dolphin-house',
    'group-snorkeling-adventure-in-marsa-alam',
    'nefertari-submarine-adventure-and-sunset-dinner-cruise-from-marsa-alam',
    'luxor-full-day-excursion-from-marsa-alam',
  ],
  'private-tour-transfer-from-luxor-to-hurghada-by-bus': [
    'private-tour-transfer-from-hurghada-to-luxor',
    'private-tour-transfer-from-luxor-to-aswan-by-bus',
    'luxor-private-car-and-guide',
    'giftun-island-snorkeling-day-trip-from-hurghada',
  ],
  'private-tour-transfer-from-luxor-to-aswan-by-bus': [
    'private-tour-transfer-from-aswan-to-luxor-by-bus',
    'day-tour-to-esna-edfu-kom-ombo-from-luxor',
    'aswan-private-car-and-guide',
    'luxor-private-car-and-guide',
  ],
  'private-tour-transfer-from-hurghada-to-luxor': [
    'private-tour-transfer-from-luxor-to-hurghada-by-bus',
    'luxor-private-car-and-guide',
    'private-tour-full-day-to-grand-west-bank',
    'day-tour-to-karnak-luxor-temples-luxor-museum',
  ],
  'private-tour-transfer-from-aswan-to-luxor-by-bus': [
    'private-tour-transfer-from-luxor-to-aswan-by-bus',
    'day-tour-to-esna-edfu-kom-ombo-from-luxor',
    'aswan-private-car-and-guide',
    'abu-simbel-by-car-from-aswan',
  ],
  'memphis-saqqara-and-dahshur-group-day-tour': [
    'private-tour-memphis-saqqara-and-dahshur',
    'pyramids-of-giza-and-sphinx-group-day-tour',
    'private-tour-pyramids-of-giza-sphinx-memphis-and-saqqara',
    'fayoum-meidum-hawara-pyramids-group-day-tour',
  ],
  'sufi-dance-tanoura-show-in-the-wikala-of-el-ghoury': [
    'cairo-dinner-cruise-with-belly-dancing-show',
    'the-giza-sound-and-light-show-experience',
    'private-tour-the-grand-old-cairo-tour',
    'the-grand-islamic-day-tour',
  ],
  'cairo-sky-adventure': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'the-giza-sound-and-light-show-experience',
    'cairo-private-car-and-guide',
    'cairo-dinner-cruise-with-belly-dancing-show',
  ],
  'private-tour-pyramids-of-giza-sphinx-memphis-and-saqqara': [
    'private-tour-memphis-saqqara-and-dahshur',
    'pyramids-of-giza-and-grand-egyptian-museum',
    'memphis-saqqara-citadel-khan-tour',
    'cairo-private-car-and-guide',
  ],
  'gateway-to-the-past-luxor-airport-transfer': [
    'luxor-private-car-and-guide',
    'private-tour-full-day-to-grand-west-bank',
    'private-tour-transfer-from-luxor-to-aswan-by-bus',
    'private-tour-transfer-from-luxor-to-hurghada-by-bus',
  ],
  'private-tour-2-day-trip-to-bahariya-oasis': [
    '4-days-white-desert-wadi-al-hittan-exploration',
    'desert-horizons-7-day-bahariya-siwa-oasis-tour',
    'western-desert-djara-and-obeiyed-caves',
    'siwa-oasis-adventure-tour',
  ],
  'siwa-oasis-adventure-tour': [
    '3-day-siwa-journey-from-alexandria',
    'desert-horizons-7-day-bahariya-siwa-oasis-tour',
    'private-tour-2-day-trip-to-bahariya-oasis',
  ],
  '14-day-egypt-luxury-family-holiday': [
    'cairo-and-nile-cruise-8-day-family-package',
    'cairo-and-alexandria-4-days-family-package',
    '11-day-the-splendor-of-egypt-tour',
  ],
  'full-day-trip-to-cairo-by-plane-from-sharm-el-sheikh': [
    'mount-sinai-and-st-catherine-full-day-tour-from-sharm',
    'dahab-blue-hole-desert-snorkel-group-day-tour-from-sharm',
    'diving-sea-trip-in-sharm-el-sheikh',
  ],
};

const allSlugs = [...new Set([...Object.keys(PICKS), ...Object.values(PICKS).flat()])];
const tours = await q(
  `*[_type=="tour" && !(_id in path("drafts.**")) && hidden!=true && slug[_key=="en"][0].value.current in ${JSON.stringify(allSlugs)}]{_id,_rev,"s":slug[_key=="en"][0].value.current,"rel":relatedTours[]->slug[_key=="en"][0].value.current}`,
);
const bySlug = Object.fromEntries(tours.map((t) => [t.s, t]));
for (const s of allSlugs) if (!bySlug[s]) throw new Error(`tour not found or hidden: ${s}`);

const mutations = [];
const ids = [];
for (const [page, picks] of Object.entries(PICKS)) {
  if (picks.includes(page)) throw new Error(`${page} recommends itself`);
  const t = bySlug[page];
  console.log(`${page}\n   was: ${(t.rel || []).join(', ')}\n   now: ${picks.join(', ')}`);
  ids.push(t._id);
  const refs = picks.map((s, i) => ({ _type: 'reference', _ref: bySlug[s]._id, _key: `rtc${i}${bySlug[s]._id.replace(/[^a-zA-Z0-9]/g, '').slice(-10)}` }));
  mutations.push({ patch: { id: t._id, ifRevisionID: t._rev, set: { relatedTours: refs } } });
}

if (!APPLY) {
  console.log(`dry run, ${mutations.length} mutations; pass --apply to write`);
  process.exit(0);
}
const snapshots = await q(`*[_id in ${JSON.stringify(ids)}]`);
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/related-tours-clicked.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(snapshots, null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied', out.results.length, 'transaction', out.transactionId);
