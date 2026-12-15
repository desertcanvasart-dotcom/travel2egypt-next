import { groq } from 'next-sanity';

import { articleTourProjectionParam, type ArticleTour } from '@/lib/articleTours';
import { EN_SLUG, PRODUCTS_BY_SLUGS_FILTER } from '@/lib/products/bySlug';
import { sharedFetch } from '@/sanity/lib/sharedFetch';

/**
 * Tour blocks for page types that carry no city and no hand-set tour field:
 * travel tips and vessel (Nile cruise ship / dahabiya) pages (audit, 14 Dec
 * 2026). Both ended without a single bookable product.
 *
 * The picks are EN product slugs, resolved by slug (never by document ID).
 * A product that is later merged away (`hidden`) drops out on its own, and a
 * block with fewer than two products is not shown.
 */

// ── Travel tips ─────────────────────────────────────────────────────────────

/** The three first-visit itineraries, for tips that help plan a whole trip. */
const FIRST_VISIT = [
  'epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs',
  'cairo-and-nile-cruise-tour',
  '10-day-egypt-cairo-alexandria-luxor-aswan',
];

const CAIRO_ON_FOOT = [
  'cairo-private-car-and-guide',
  'private-tour-the-grand-old-cairo-tour',
  'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
];
const AIRPORT_TRANSFERS = [
  'transfer-from-cairo-airport-to-hotel',
  'gateway-to-the-past-luxor-airport-transfer',
  'hurghada-airport-transfer',
];

/**
 * Picks by the tip's EN slug (list approved by the owner, 15 Dec 2026).
 *
 * A tip that is not listed shows no tours: it ends with the "ask our
 * specialists" band. Until 15 Dec 2026 such tips fell back to FIRST_VISIT, so
 * every new tip repeated the same three packages, even the one for travellers
 * in trouble. Left out on purpose: when-something-goes-wrong-in-egypt,
 * toilets-in-egypt, electricity-in-egypt, travel-insurance.
 */
export const TIP_TOURS: Record<string, string[]> = {
  'about-egypt': FIRST_VISIT,
  'choosing-a-guide-or-tour-operator-in-egypt': FIRST_VISIT,
  'vegetarian-travelers-to-egypt': FIRST_VISIT,
  'booking-a-nile-cruise-without-surprises': [
    '5-day-river-cruise-from-luxor',
    '4-days-cruise-from-aswan-to-luxor',
    'cairo-and-nile-cruise-tour',
  ],
  'airports-in-egypt': AIRPORT_TRANSFERS,
  'getting-there': AIRPORT_TRANSFERS,
  'bargaining-in-egypt': CAIRO_ON_FOOT,
  'touts-in-egypt': CAIRO_ON_FOOT,
  'transportation-in-egypt': [
    'cairo-private-car-and-guide',
    'private-tour-transfer-from-luxor-to-aswan-by-bus',
    'private-tour-transfer-from-luxor-to-hurghada-by-bus',
  ],
  'traveling-with-kids': [
    'cairo-and-alexandria-4-days-family-package',
    'cairo-and-nile-cruise-8-day-family-package',
    '14-day-egypt-luxury-family-holiday',
  ],
  'visiting-a-religious-site': [
    'private-tour-the-grand-old-cairo-tour',
    'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
    'nmec-royal-mummies-old-cairo',
  ],
  'attractions-entrance-fees': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'private-tour-full-day-to-grand-west-bank',
    'abu-simbel-by-car-from-aswan',
  ],
  'culinary-journey-in-egypt': [
    'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
    'private-tour-day-tour-to-alexandria-from-cairo',
    'nubian-life-private-nubian-village-and-nile-tour-with-motor-boat',
  ],
  'cultural-etiquette-in-egypt': [
    'the-grand-islamic-day-tour',
    'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
    'nubian-life-private-nubian-village-and-nile-tour-with-motor-boat',
  ],
  'currency-in-egypt': [
    'egyptian-museum-citadel-and-khan-el-khalili-bazaar',
    'private-tour-local-market-with-horse-carriage',
    'nubian-museum-local-market-tour-in-aswan',
  ],
  'egypt-weather-guide': [
    'cairo-and-nile-cruise-tour',
    '11-day-the-splendor-of-egypt-tour',
    'the-pearl-of-red-sea-hurghada',
  ],
  'health-and-safety': [
    'transfer-from-cairo-airport-to-hotel',
    'cairo-private-car-and-guide',
    'luxor-private-car-and-guide',
  ],
  'language-in-egypt': [
    'private-tour-memphis-saqqara-and-dahshur',
    'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
    'nubian-life-private-nubian-village-and-nile-tour-with-motor-boat',
  ],
  'opening-hours-and-public-holidays': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'private-tour-karnak-temple-luxor-temple',
    'abu-simbel-by-car-from-aswan',
  ],
  // Hassle-Free packages: the visa is included.
  'passport-and-visa': [
    '4-day-history-culture-escape',
    'cairo-and-nile-cruise-tour',
    '11-day-cairo-and-nile-cruise-round-trip',
  ],
  'ramadan-in-egypt': [
    'the-grand-islamic-day-tour',
    'giza-pyramids-sultan-hassan-and-khan-el-khalili',
    'egyptian-museum-citadel-and-khan-el-khalili-bazaar',
  ],
  'solo-woman-traveler-in-egypt': [
    '9-day-egypt-group-tour-cairo-abu-simbel-nile',
    'cairo-and-nile-cruise-tour',
    'cairo-private-car-and-guide',
  ],
  'staying-connected-in-egypt': [
    'transfer-from-cairo-airport-to-hotel',
    'aswan-airport-transfer',
    'hurghada-airport-transfer',
  ],
  // Car and guide leaves tickets out, so students buy theirs at the student rate.
  'student-travelers': [
    'pyramids-of-giza-and-sphinx-group-day-tour',
    'luxor-private-car-and-guide',
    'aswan-felucca-adventure',
  ],
  'time-in-egypt': [
    'the-grand-islamic-day-tour',
    'private-tour-the-grand-old-cairo-tour',
    'private-tour-karnak-temple-luxor-temple',
  ],
  'tipping-in-egypt': [
    'cairo-private-car-and-guide',
    '5-day-river-cruise-from-luxor',
    'cairo-and-nile-cruise-tour',
  ],
  'tips-on-accommodations': [
    'marriott-mena-house-4-days-stay',
    'dahabiya-nile-cruise-luxor-to-aswan',
    'the-pearl-of-red-sea-hurghada',
  ],
  'travel-with-disabilities': [
    'pyramids-of-giza-and-grand-egyptian-museum',
    'marriott-mena-house-4-days-stay',
  ],
  'water-safety-in-egypt-advice-for-travelers': [
    'giftun-island-snorkeling-day-trip-from-hurghada',
    '11-day-the-splendor-of-egypt-tour',
    '14-night-nile-cruise-and-hurghada-stay',
  ],
};

export function travelTipTourSlugs(tipEnSlug: string | null | undefined): string[] {
  return (tipEnSlug && TIP_TOURS[tipEnSlug]) || [];
}

// ── Vessels ─────────────────────────────────────────────────────────────────

const VESSEL_TOURS = {
  lakeNasser: ['4-days-lake-nasser-cruise-from-abu-simbel', '5-day-lake-nasser-cruise-from-aswan'],
  dahabiya: [
    'dahabiya-nile-cruise-luxor-to-aswan',
    '7-days-dahabiya-nile-cruise-from-aswan-to-luxor',
    '12-day-egypt-group-tour-cairo-dahabiya-red-sea',
  ],
  nileShip: ['4-days-cruise-from-aswan-to-luxor', '5-day-river-cruise-from-luxor', 'cairo-and-nile-cruise-tour'],
};

/**
 * Itineraries of the vessel's kind. These are not sailings on the named
 * vessel (ships are confirmed at booking), so the block heading says
 * "itineraries", never "on this ship".
 */
export function vesselTourSlugs(vessel: { type?: string | null; cruiseRoute?: string | null }): string[] {
  if (vessel.cruiseRoute === 'lake-nasser') return VESSEL_TOURS.lakeNasser;
  if (vessel.type === 'dahabiya') return VESSEL_TOURS.dahabiya;
  return VESSEL_TOURS.nileShip;
}

const VESSEL_HEADING = {
  lakeNasser: { en: 'Lake Nasser cruise itineraries', es: 'Itinerarios de crucero por el lago Nasser', ja: 'ナセル湖クルーズの旅程' },
  dahabiya: { en: 'Dahabiya itineraries', es: 'Itinerarios en dahabiya', ja: 'ダハビーヤの旅程' },
  nileShip: { en: 'Nile cruise itineraries', es: 'Itinerarios de crucero por el Nilo', ja: 'ナイル川クルーズの旅程' },
} as const;

export function vesselToursHeading(vessel: { type?: string | null; cruiseRoute?: string | null }, locale: string): string {
  const kind = vessel.cruiseRoute === 'lake-nasser' ? 'lakeNasser' : vessel.type === 'dahabiya' ? 'dahabiya' : 'nileShip';
  const row = VESSEL_HEADING[kind];
  return locale === 'es' ? row.es : locale === 'ja' ? row.ja : row.en;
}

export function tipToursHeading(locale: string): string {
  if (locale === 'es') return 'Tours relacionados';
  if (locale === 'ja') return '関連ツアー';
  return 'Tours to go with this';
}

// ── Lookup ──────────────────────────────────────────────────────────────────

const curatedToursQuery = groq`*[${PRODUCTS_BY_SLUGS_FILTER}]{
  "enSlug": ${EN_SLUG},
  "p": ${articleTourProjectionParam}
}`;

/** The products for these EN slugs, in the given order. Fewer than two → none. */
export async function curatedTours(slugs: string[], locale: string): Promise<ArticleTour[]> {
  if (!slugs.length) return [];
  const rows = await sharedFetch<Array<{ enSlug?: string; p: ArticleTour }>>(curatedToursQuery, { slugs, locale });
  const bySlug = new Map((rows ?? []).map((r) => [r.enSlug, r.p]));
  const out = slugs.map((s) => bySlug.get(s)).filter((p): p is ArticleTour => Boolean(p && p.slug));
  return out.length >= 2 ? out.slice(0, 3) : [];
}

/** Every product for these EN slugs, in the given order (no minimum, no cap). */
export async function productsBySlugs(slugs: string[], locale: string): Promise<Array<ArticleTour & { enSlug: string }>> {
  if (!slugs.length) return [];
  const rows = await sharedFetch<Array<{ enSlug?: string; p: ArticleTour }>>(curatedToursQuery, { slugs, locale });
  const bySlug = new Map((rows ?? []).map((r) => [r.enSlug, r.p]));
  return slugs.flatMap((s) => {
    const p = bySlug.get(s);
    return p && p.slug ? [{ ...p, enSlug: s }] : [];
  });
}
