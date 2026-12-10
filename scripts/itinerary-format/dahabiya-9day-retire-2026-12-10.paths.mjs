/** Old URL → new URL, 9-day Dahabiya Luxor to Aswan (owner, 10 Dec 2026). Shared by the retire and redirect scripts. */
export const KEEP = 'tour.dahabiya-nile-cruise-luxor-to-aswan';
const NEW = { en: '/dahabiya-nile-cruise-luxor-to-aswan', es: '/es/crucero-en-dahabiya-por-el-nilo-de-luxor-a-asuan', ja: '/ja/dahabiya-nairu-kuruzu-rukusoru-kara-asuwan' };
export const NEW_PATHS = NEW;
/** The six 7-day Luxor→Aswan boat pages (the Aswan→Luxor page stays). */
export const OLD_SLUGS = {
  'tour.7-days-luxor-to-aswan-dahabiya-cruise': { en: '7-days-luxor-to-aswan-dahabiya-cruise', es: 'la-malouka-rio-arriba-siete-dias-de-luxor-a-asuan', ja: 'maruka-go-rukusoru-kara-asuwan-e-dahabiya-de-sakanoboru-7' },
  'tour.7-days-luxury-dahabiya-cruise-on-the-nile': { en: '7-days-luxury-dahabiya-cruise-on-the-nile', es: 'el-nil-elegance-siete-dias-de-luxor-a-asuan', ja: 'erunirueregansu-go-nairu-o-meguru-joshitsu-na-dahabiya-7' },
  'tour.7-days-luxury-dahabiya-nile-cruise': { en: '7-days-luxury-dahabiya-nile-cruise', es: 'la-meroe-siete-dias-en-el-nilo-de-luxor-a-asuan', ja: 'meroe-go-nairu-o-iku-joshitsu-na-dahabiya-7-nichikan' },
  'tour.7-days-of-splendor-exploring-the-nile-on-a-roman-dahabiya': { en: '7-days-of-splendor-exploring-the-nile-on-a-roman-dahabiya', es: 'siete-dias-en-el-nilo-de-luxor-a-asuan-a-bordo-de-la-roman', ja: 'roman-go-de-meguru-nairu-7-nichikan-joki-sen-izen-no-ryugi' },
  'tour.adelaide-dahabiya-nile-cruise': { en: 'adelaide-dahabiya-nile-cruise', es: 'la-adelaide-siete-dias-en-el-nilo-entre-luxor-y-asuan', ja: 'aderaido-go-de-meguru-nairu-7-nichikan-rukusoru-kara-asuwan' },
  'tour.agatha-dahabiya-journey-along-the-nile': { en: 'agatha-dahabiya-journey-along-the-nile', es: 'la-agatha-siete-dias-en-el-nilo-de-luxor-a-asuan', ja: 'agasa-go-de-iku-nairu-no-tabi-rukusoru-kara-asuwan-e-7' },
};
export const OLD_PATHS = {};
for (const s of Object.values(OLD_SLUGS)) for (const l of ['en', 'es', 'ja']) OLD_PATHS[`${l === 'en' ? '' : `/${l}`}/${s[l]}`] = NEW[l];
