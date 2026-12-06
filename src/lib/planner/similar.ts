/**
 * "Similar trips from €X" (owner, 6 Dec): the closest private package that has a price.
 * Places are listed here because the `cities` field on packages is mostly just the start city.
 * Prices, titles and days always come from Sanity; a package without a price is never offered.
 */
import type { PlaceId } from './places';
import type { Trip } from './route';

export const PACKAGE_PLACES: Record<string, PlaceId[]> = {
  'private-tour-2-days-1-night-trip-to-saint-catherine-from-cairo': ['cairo', 'st-catherine'],
  'private-tour-2-day-trip-to-bahariya-oasis': ['cairo', 'bahariya'],
  'private-tour-2-day-trip-to-alexandria-from-cairo': ['cairo', 'alexandria'],
  '4-day-history-culture-escape': ['cairo'],
  'cairo-and-alexandria-4-days-family-package': ['cairo', 'alexandria'],
  '4-days-cruise-from-aswan-to-luxor': ['aswan', 'luxor'],
  'epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs': ['cairo', 'aswan', 'luxor'],
  'desert-horizons-7-day-bahariya-siwa-oasis-tour': ['cairo', 'bahariya', 'siwa'],
  'cairo-and-nile-cruise-tour': ['cairo', 'luxor', 'aswan'],
  'luxor-personalized-vacation': ['luxor'],
  'aswan-personalized-vacation': ['aswan'],
  '10-day-egypt-cairo-alexandria-luxor-aswan': ['cairo', 'alexandria', 'luxor', 'aswan', 'abu-simbel'],
  '10-days-nile-dreamer-tour-experience': ['cairo', 'aswan', 'luxor'],
  '11-day-the-splendor-of-egypt-tour': ['cairo', 'aswan', 'luxor', 'hurghada'],
  '11-day-cairo-and-nile-cruise-round-trip': ['cairo', 'luxor', 'aswan'],
  '13-day-egypt-nile-sinai-and-red-sea': ['cairo', 'luxor', 'aswan', 'abu-simbel', 'st-catherine', 'sharm'],
  '14-day-egypt-luxury-family-holiday': ['cairo', 'aswan', 'luxor', 'hurghada'],
  '14-night-nile-cruise-and-hurghada-stay': ['luxor', 'aswan', 'hurghada'],
  'tour-of-egypt': ['cairo', 'abu-simbel', 'aswan', 'luxor', 'hurghada', 'sharm', 'st-catherine'],
};

export interface PricedPackage { slug: string; title: string; days: number; priceFrom: number }

/** At least two thirds of the places in common, and a length within two days (or a fifth, on long trips). */
const MIN_OVERLAP = 2 / 3;

export function similarPackage(trip: Trip, packages: PricedPackage[]): PricedPackage | null {
  const mine = new Set(trip.stops.map((s) => s.id));
  if (!mine.size) return null;
  let best: { p: PricedPackage; score: number } | null = null;
  for (const p of packages) {
    const places = PACKAGE_PLACES[p.slug];
    if (!places || !(p.priceFrom > 0)) continue;
    const common = places.filter((x) => mine.has(x)).length;
    const overlap = common / new Set([...places, ...mine]).size;
    const gap = Math.abs(p.days - trip.days);
    if (overlap < MIN_OVERLAP || gap > Math.max(2, Math.round(trip.days / 5))) continue;
    const score = overlap - gap * 0.04;
    if (!best || score > best.score) best = { p, score };
  }
  return best?.p ?? null;
}
