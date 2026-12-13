/** Old URL → new URL, Sinai sunrise trek page merged into the Sharm night tour (owner, 13 Dec 2026). */
export const KEEP = 'tour.mount-sinai-and-st-catherine-full-day-tour-from-sharm';
export const NEW_PATHS = { en: '/mount-sinai-and-st-catherine-full-day-tour-from-sharm', es: '/es/de-sharm-el-sheij-al-monte-sinai-y-santa-catalina-dia-completo', ja: '/ja/shinai-no-yoru-to-asa-chojo-no-hinode-to-sono-shita-de-1-500' };
export const OLD_ID = 'tour.mount-sinai-sunrise-trek-group-day-tour';
export const OLD_SLUGS = { [OLD_ID]: {"en":"mount-sinai-sunrise-trek-group-day-tour","es":"ascenso-al-amanecer-al-monte-sinai-y-monasterio-de-santa-catalina","ja":"shinai-san-sanraizutorekkingu-sen-go-hyaku-nen-tsuzuku"} };
export const OLD_PATHS = {};
for (const s of Object.values(OLD_SLUGS)) for (const l of ['en', 'es', 'ja']) if (s[l]) OLD_PATHS[`${l === 'en' ? '' : `/${l}`}/${s[l]}`] = NEW_PATHS[l];
