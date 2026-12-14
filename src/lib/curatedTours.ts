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

/** Country-wide tips: the three first-visit itineraries. */
const TIP_DEFAULT = [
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

/** Tips whose subject has matching products, by the tip's EN slug. */
const TIP_TOURS: Record<string, string[]> = {
  'transportation-in-egypt': [
    'cairo-private-car-and-guide',
    'private-tour-transfer-from-luxor-to-aswan-by-bus',
    'private-tour-transfer-from-luxor-to-hurghada-by-bus',
  ],
  'airports-in-egypt': AIRPORT_TRANSFERS,
  'getting-there': AIRPORT_TRANSFERS,
  'traveling-with-kids': [
    'cairo-and-alexandria-4-days-family-package',
    'cairo-and-nile-cruise-8-day-family-package',
    '14-day-egypt-luxury-family-holiday',
  ],
  'bargaining-in-egypt': CAIRO_ON_FOOT,
  'touts-in-egypt': CAIRO_ON_FOOT,
  'visiting-a-religious-site': [
    'private-tour-the-grand-old-cairo-tour',
    'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
    'nmec-royal-mummies-old-cairo',
  ],
};

export function travelTipTourSlugs(tipEnSlug: string | null | undefined): string[] {
  return (tipEnSlug && TIP_TOURS[tipEnSlug]) || TIP_DEFAULT;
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
