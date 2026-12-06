/** Old URL → new URL, Lake Nasser by Small Boat (owner, 6 Dec 2026). Shared by the retire and redirect scripts. */
const P3 = { en: '/lake-nasser-by-small-boat-3-nights', es: '/es/lago-nasser-en-barco-pequeno-3-noches', ja: '/ja/kogata-boto-de-meguru-naseru-ko-3-paku' };
const P4 = { en: '/lake-nasser-by-small-boat-4-nights', es: '/es/lago-nasser-en-barco-pequeno-4-noches', ja: '/ja/kogata-boto-de-meguru-naseru-ko-4-haku' };
export const NEW_PATHS = { 3: P3, 4: P4 };
/** Retired documents (id → keeper nights) with their slugs, and the 3-night page's own old slugs. */
export const OLD_SLUGS = {
  // the 29 Nov small-boat page itself, renamed to the 3-night URLs
  'tour.lake-nasser-boat-safari-abu-simbel-to-aswan': [3, { en: 'lake-nasser-boat-safari-abu-simbel-to-aswan', es: 'lago-nasser-en-barco-pequeno-de-abu-simbel-a-asuan', ja: 'naseru-ko-kogata-boto-safari' }],
  'tour.lake-nasser-birdwatching-boat-safari': [3, { en: 'lake-nasser-birdwatching-boat-safari', es: 'safari-en-barco-y-observacion-de-aves-en-el-lago-nasser', ja: 'naseru-ko-yacho-kansatsu-boto-safari' }],
  'tour.2-day-nubian-desert-nature-wildlife-retreat': [3, { en: '2-day-nubian-desert-nature-wildlife-retreat', es: 'dos-dias-en-el-desierto-nubio-un-retiro-silencioso-cerca-del-lago-nasser', ja: 'nubia-sabaku-no-ni-nichikan-naseru-mizuumi-chikaku-no' }],
  'wp-page-130067': [4, { en: '4-day-ultimate-lake-nasser-experience', es: 'cuatro-dias-en-el-lago-nasser-pesca-desierto-y-los-templos-rescatados', ja: 'naseru-ko-no-yon-nichikan-tsuri-to-sabaku-to-kyushutsu-sa-re' }],
  // owner 28 Nov merged the 3-day fishing safari into the 4-day one: it follows it to 4 Nights
  'wp-page-129996': [4, { en: '3-day-nubian-fishing-safari', es: 'tres-dias-en-el-lago-nasser-un-safari-nubio-de-pesca', ja: 'naseru-ko-no-san-nichikan-nubianfisshingusafari' }],
};
export const OLD_PATHS = {};
for (const [n, s] of Object.values(OLD_SLUGS)) for (const l of ['en', 'es', 'ja']) OLD_PATHS[`${l === 'en' ? '' : `/${l}`}/${s[l]}`] = NEW_PATHS[n][l];
