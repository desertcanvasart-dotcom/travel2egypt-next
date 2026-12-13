/**
 * Hand-set "end tours" on the transport pages of the city guides ("Getting
 * around X", "How to go to X"): the matching transfer, car-and-guide day or
 * the day tour that solves the journey (audit, 14 Dec 2026). Production.
 * Only fills pages whose endTours is empty; snapshots every doc first.
 *   node scripts/transport-guide-tour-links-2026-12-14.mjs [--apply]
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

const NILE_ROAD = [
  'day-tour-to-esna-edfu-kom-ombo-from-luxor',
  'private-tour-transfer-from-luxor-to-aswan-by-bus',
  'private-tour-transfer-from-aswan-to-luxor-by-bus',
];
const ABU_SIMBEL = ['abu-simbel-by-car-from-aswan', 'abu-simbel-by-plane-from-aswan', 'abu-simbel-temples-day-tour-from-aswan'];
const SHARM = [
  'sharm-el-sheikh-airport-transfer',
  'mount-sinai-and-st-catherine-full-day-tour-from-sharm',
  'dahab-blue-hole-desert-snorkel-group-day-tour-from-sharm',
];

// "<city EN slug>/<article EN slug>" → EN tour slugs, in display order (max 3).
const PAGES = {
  'cairo/getting-around-cairo': ['cairo-private-car-and-guide', 'transfer-from-cairo-airport-to-hotel', 'pyramids-of-giza-and-grand-egyptian-museum'],
  'cairo/how-to-go-to-cairo': ['transfer-from-cairo-airport-to-hotel', 'cairo-private-car-and-guide', '4-day-history-culture-escape'],
  'giza/how-to-get-to-giza': ['cairo-private-car-and-guide', 'pyramids-of-giza-and-grand-egyptian-museum', 'transfer-from-cairo-airport-to-hotel'],
  'luxor/luxor-local-transport-guide': ['luxor-private-car-and-guide', 'private-tour-transfer-from-luxor-to-aswan-by-bus', 'private-tour-transfer-from-luxor-to-hurghada-by-bus'],
  'aswan/getting-around-in-aswan': ['aswan-private-car-and-guide', 'aswan-airport-transfer', 'private-tour-transfer-from-aswan-to-luxor-by-bus'],
  'hurghada/public-transport-in-hurghada': ['hurghada-airport-transfer', 'private-tour-transfer-from-hurghada-to-luxor'],
  'abu-simbel/how-to-go-in-abu-simbel': ABU_SIMBEL,
  'abu-simbel/getting-around-in-abu-simbel': ABU_SIMBEL,
  'sharm-el-sheikh/transport-to-sharm-el-sheikh': SHARM,
  'sharm-el-sheikh/getting-around-sharm-el-sheikh': SHARM,
  'marsa-alam/getting-around-in-marsa-alam': ['private-tour-transfer-from-luxor-to-marsa-alam-by-car', 'luxor-full-day-excursion-from-marsa-alam', 'marsa-alam-to-cairo-full-day-tour-by-plane'],
  'edfu/how-to-go-to-edfu': NILE_ROAD,
  'edfu/edfu-getting-around-guide': NILE_ROAD,
  'esna/how-to-go-to-esna': NILE_ROAD,
  'esna/getting-around-in-esna': NILE_ROAD,
  'kom-ombo/public-transport-in-kom-ombo': NILE_ROAD,
  'alexandria/getting-to-alexandria': ['private-tour-day-tour-to-alexandria-from-cairo', 'private-tour-2-day-trip-to-alexandria-from-cairo', 'alexandria-catacombs-pompeys-pillar-group-day-tour-from-cairo'],
  'al-fayoum/how-to-go-to-al-fayoum': ['fayoum-meidum-hawara-pyramids-group-day-tour', 'fayoum-desert-adventure', 'meidum-and-hawara-pyramids-from-cairo'],
  'bahariya-oasis/how-to-go-to-bahariya-oasis': ['private-tour-2-day-trip-to-bahariya-oasis', '4-days-white-desert-wadi-al-hittan-exploration', 'desert-horizons-7-day-bahariya-siwa-oasis-tour'],
  'al-minya/how-to-go-to-al-minya': ['minya-day-tour', '10-days-the-splendid-minya-tour'],
  'dahab/how-to-go-in-dahab': ['ramasside-tours', 'dahab-blue-hole-desert-snorkel-group-day-tour-from-sharm'],
  'qena/transport-to-qena': ['dendera-and-abydos-temples-from-luxor', 'dendera-and-abydos-temple-day-tour-from-hurghada'],
};

const allSlugs = [...new Set(Object.values(PAGES).flat())];
const tours = await q(
  `*[_type=="tour" && !(_id in path("drafts.**")) && hidden!=true && slug[_key=="en"][0].value.current in ${JSON.stringify(allSlugs)}]{_id,"s":slug[_key=="en"][0].value.current}`,
);
const idOf = Object.fromEntries(tours.map((t) => [t.s, t._id]));
for (const s of allSlugs) if (!idOf[s]) throw new Error(`tour not found or hidden: ${s}`);

const articles = await q(
  `*[_type=="guideArticle" && !(_id in path("drafts.**"))]{_id,_rev,"key":parentCity->slug[_key=="en"][0].value.current + "/" + slug[_key=="en"][0].value.current,"n":count(endTours)}`,
);
const byKey = Object.fromEntries(articles.map((a) => [a.key, a]));

const mutations = [];
const ids = [];
for (const [key, picks] of Object.entries(PAGES)) {
  const a = byKey[key];
  if (!a) throw new Error(`guide page not found: ${key}`);
  if (a.n) {
    console.log(`skip (already has picks): ${key}`);
    continue;
  }
  ids.push(a._id);
  const refs = picks.map((s, i) => ({ _type: 'reference', _ref: idOf[s], _key: `tgl${i}${idOf[s].replace(/[^a-zA-Z0-9]/g, '').slice(-10)}` }));
  mutations.push({ patch: { id: a._id, ifRevisionID: a._rev, set: { endTours: refs } } });
  console.log(`${key} → ${picks.join(', ')}`);
}

if (!APPLY) {
  console.log(`dry run, ${mutations.length} mutations; pass --apply to write`);
  process.exit(0);
}
const snapshots = await q(`*[_id in ${JSON.stringify(ids)}]`);
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/transport-guide-tour-links.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(snapshots, null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied', out.results.length, 'transaction', out.transactionId);
