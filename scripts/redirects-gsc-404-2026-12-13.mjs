/**
 * Redirects from the Search Console "Not found (404)" export of 13 Dec 2026 (first 1,000 of 3,902 URLs).
 * Tested live: 512 already reach a page, 292 answer 410 on purpose, 196 still failed. The old WordPress
 * URLs below have a clear live match and now 301 straight to it. The rest stay 404 (no clear match).
 * Hand edit of migration/redirect-map.generated.ts (never redirect-map:regenerate).
 *   node scripts/redirects-gsc-404-2026-12-13.mjs [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';

const NEW = {
  // English guides, monuments, hotels
  '/arrival-in-kom-ombo': '/guide/kom-ombo/arrival-in-kom-ombo',
  '/kom-ombo-travel-guide/arrival-in-kom-ombo': '/guide/kom-ombo/arrival-in-kom-ombo',
  '/kom-ombo-travel-guide/annual-events-in-kom-ombo': '/guide/kom-ombo/annual-events-in-kom-ombo',
  '/al-fayoum-travel-guide/biahmu': '/guide/al-fayoum/biahmu',
  '/al-fayoum': '/guide/al-fayoum',
  '/cairo-travel-guide/mosque-of-al-muayyad-shaykh': '/wiki/monuments/mosque-of-al-muayyad-shaykh',
  '/cairo-travel-guide/the-hanging-church': '/wiki/monuments/the-hanging-church',
  '/cairo-travel-guide/mosque-madrassa-of-al-ghouri': '/wiki/monuments/mosque-madrassa-of-al-ghouri',
  '/cairo-travel-guide/northern-enclosure': '/guide/cairo/northern-enclosure-of-the-citadel',
  '/history-of-al-quseir': '/guide/al-quseir/history-of-al-quseir',
  '/qena-travel-guide/the-temple-of-hathor': '/wiki/monuments/the-temple-of-hathor',
  '/qena-travel-guide/navigating-qena': '/guide/qena/navigating-qena',
  '/akhmim-travel-guide/only-in-akhmim': '/guide/akhmim/only-in-akhmim',
  '/beni-suef-guided-tours': '/guide/beni-suef/beni-suef-guided-tours',
  '/beni-suef-travel-guide/pyramid-of-meidum': '/guide/beni-suef/pyramid-of-meidum',
  '/best-marsa-alam-tours': '/guide/marsa-alam/best-marsa-alam-tours',
  '/siwa-oasis-travel-guide/siwa-house-museum': '/guide/siwa-oasis/siwa-house-museum',
  '/siwa-oasis-travel-guide/temple-of-the-oracle': '/guide/siwa-oasis/temple-of-the-oracle',
  '/siwa-oasis-travel-guide/siwa-hotel-guide': '/guide/siwa-oasis/top-hotels-in-siwa-oasis',
  '/giza-travel-guide/tomb-of-general-horemheb': '/wiki/monuments/tomb-of-general-horemheb',
  '/giza-travel-guide/transport-to-giza': '/guide/giza/how-to-get-to-giza',
  '/giza-travel-guide/accommodations-shadow': '/guide/giza/top-hotels-in-giza',
  '/giza-travel-guide/history-pyramids': '/guide/giza/giza-historical-overview',
  '/tuna-el-gabal': '/guide/al-minya/tuna-el-gebel',
  '/ismailia-travel-guide/ismailia-flavors': '/guide/ismailia/ismailia-flavors',
  '/ismailia-travel-guide/taste-of-ismailia': '/guide/ismailia/ismailia-flavors',
  '/sohag-travel-guide/sohag-hotel-guide': '/guide/sohag/sohag-hotel-guide',
  '/sohag-travel-guide/accommodation-tradition': '/guide/sohag/sohag-hotel-guide',
  '/past-narratives-in-dakhla-oasis': '/guide/dakhla-oasis/history-of-dakhla-oasis',
  '/egypt-travel-guide/edfu/introducing-edfu/history': '/guide/edfu/edfu-historical-guide',
  '/steigenberger-nile-palace-luxor-hotel': '/hotels/steigenberger-nile-palace-luxor-hotel',
  '/double-tree-sharks-bay-resort': '/hotels/double-tree-sharks-bay-resort',
  '/maritim-jolie-ville-kings-island-luxor': '/hotels/maritim-jolie-ville-kings-island-luxor',
  '/dream-lodge-hotel-siwa-oasis': '/hotels/dream-lodge-hotel-siwa-oasis',
  // English tours and hubs
  '/05-day-river-cruise-from-luxor': '/5-day-river-cruise-from-luxor',
  '/tours/private-tour-2-day-trip-to-alexandria/private-tour-2-day-trip-to-alexandria-from-cairo': '/private-tour-2-day-trip-to-alexandria-from-cairo',
  '/a-journey-aboard-the-adelaide-dahabiya': '/nile-cruises/adelaide-dahabiya',
  '/14-day-egypt-tour-package-from-canada-for-families': '/14-day-egypt-luxury-family-holiday',
  '/14-day-egypt-tour-package-from-germany-for-families': '/14-day-egypt-luxury-family-holiday',
  '/10-days-the-eternal-egypt-tour': '/10-days-egypt-tours',
  '/tours-list-top-search': '/egypt-travel-packages',
  // Spanish
  '/es/convento-de-la-santa-virgen-en-dorunka': '/es/guide/asyut/el-convento-de-la-santisima-virgen-en-durunka',
  '/es/mejores-tours-en-marsa-alam': '/es/guide/marsa-alam/mejores-tours-en-marsa-alam',
  '/es/mejores-tours-en-al-fayoum': '/es/guide/al-fayoum/tours-y-excursiones-en-al-fayoum',
  '/es/abu-simble-en-avion-desde-asuan': '/es/abu-simbel-en-avion-desde-asuan',
  '/es/todoterreno-de-farafra-a-dakhla': '/es/guide/farafra/fuera-de-pista-de-farafra-a-dakhla',
  '/es/norias-de-al-fayoum': '/es/guide/al-fayoum/las-norias-de-al-fayoum',
  '/es/cosas-que-hacer-en-asuan': '/es/guide/asuan/que-hacer-en-asuan',
  '/es/maritim-jolie-ville-kings-island-luxor': '/es/hotels/maritim-jolie-ville-kings-island-luxor',
  '/es/waldorf-astoria-el-cairo-heliopolis': '/es/hotels/the-waldorf-astoria-cairo',
  '/es/historia-de-hurghada': '/es/guide/hurghada/historia-de-hurghada',
  '/es/qasr-al-farafra': '/es/guide/farafra/qasr-al-farafra',
  '/es/arrecife-sataya': '/es/guide/marsa-alam/arrecife-sataya',
  '/es/playa-de-zeytouna': '/es/guide/el-gouna/zeytuna-beach',
  '/es/guia-de-viaje-de-el-cairo/mezquita-madrasa-de-al-ghouri': '/es/wiki/monuments/mezquita-madrasa-de-al-ghouri',
  '/es/el-pasado-de-rosetta-rasheed': '/es/guide/rosetta-rasheed/rosetta-rashid-historia',
  '/es/guia-de-viaje-de-al-minya': '/es/guide/al-minya',
  '/es/guia-de-viaje-de-ismailia': '/es/guide/ismailia',
  '/es/5-dias-a-el-cairo-y-alejandria': '/es/blog/escapada-a-el-cairo-y-alejandria-un-viaje-de-5-dias-a-traves-de-los-tesoros-de-egipto',
  '/es/el-desierto-blanco-y-wadi-al-hittan': '/es/desierto-blanco-y-wadi-al-hitan-en-cuatro-dias-del-fayum-a-bahariya',
  '/es/como-moverse-por-safaga': '/es/guide/safaga/como-moverse-por-safaga',
  // Japanese
  '/ja/マルサ・アラムのおすすめツアー': '/ja/guide/marusa-aramu/marusaaramu-no-osusume-tsua',
  '/ja/マルサ・アラムの町': '/ja/guide/marusa-aramu/marusaaramu-no-machi',
  '/ja/カラードキャニオン': '/ja/guide/dahabu/karado-kyanion',
  '/ja/サタイア・リーフ': '/ja/guide/marusa-aramu/satayarifu',
  '/ja/ザイトゥーナ・ビーチ': '/ja/guide/eru-gu-na/zeitunabichi',
  '/ja/カイロへの行き方': '/ja/guide/kairo/kairo-e-no-iki-kata',
  '/ja/アル・ハキム・モスク': '/ja/wiki/monuments/アル・ハキム・モスク',
  '/ja/ナブク国立公園': '/ja/guide/sharumu-eru-sheiku/nabuku-hogo-ku',
  '/ja/モーセ山': '/ja/guide/sei-katarina/sei-katarina-san',
  '/ja/guide/kairo/hanginguchachi': '/ja/guide/kairo/hanginguchachi-aru-muarraka-kyokai',
  '/ja/シャルム・エル・シェイク旅行ガイド': '/ja/guide/sharumu-eru-sheiku',
  '/ja/イズマイリア旅行ガイド': '/ja/guide/izumairia',
  '/ja/ロゼッタ・ラシードの観光名所': '/ja/guide/rashido',
  '/ja/スエズ旅行ガイド/スエズでのツアー': '/ja/guide/suezu/suezu-no-tsua-to-moderu-kosu',
  '/ja/アル・ファイユームのおすすめツアー': '/ja/guide/aru-faiyumu/faiyumu-no-tsua-to-sho-ryoko',
  '/ja/ベスト12日間エジプト旅行プラン': '/ja/blog/12-nichikan-no-ejiputo-ryotei',
  '/ja/忘れられないエジプトの旅：10日間ツアー': '/ja/ejiputo-10-nichikan-no-tsua',
  '/ja/10日間のエジプトツアー': '/ja/ejiputo-10-nichikan-no-tsua',
  '/ja/トルコ発-エジプトツアー': '/ja/ejiputo-ryoko-pakkeeji',
};

const F = 'migration/redirect-map.generated.ts';
const src = readFileSync(F, 'utf8');
const KEY = 'export const redirects: RedirectRule[] = ';
const start = src.indexOf(KEY) + KEY.length;
const end = src.lastIndexOf('];') + 1;
const rows = JSON.parse(src.slice(start, end));
const srcs = new Set(rows.map((r) => r.source));
const dests = new Set(rows.map((r) => r.destination));
const added = [];
const problems = [];
for (const [from, to] of Object.entries(NEW)) {
  if (srcs.has(from)) problems.push(`already a source: ${from}`);
  if (srcs.has(to)) problems.push(`target is itself a redirect source (chain): ${to}`);
  if (dests.has(from)) problems.push(`an existing row lands on new source: ${from}`);
  added.push({ source: from, destination: to, permanent: true });
}
if (problems.length) throw new Error(problems.join('\n'));
const all = [...added, ...rows];
console.log(`rows ${rows.length} → ${all.length}: added ${added.length}`);
if (process.argv.includes('--targets')) for (const t of new Set(Object.values(NEW))) console.log(t);
if (process.argv.includes('--apply')) {
  writeFileSync(F, src.slice(0, start) + JSON.stringify(all, null, 2) + src.slice(end));
  console.log('WRITTEN', F);
}
