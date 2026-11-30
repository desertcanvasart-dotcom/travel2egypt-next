import 'server-only';

import { feedMockActive, getFeedSeasons, getFeedTourPrice } from './feed';
import { fromPrice, usableBands, type Band, type Season } from '@/lib/pricing/travellers';

/**
 * The price calculator's switch and data (29 Nov 2026). Ships OFF: with no
 * PRICE_FORM_ENABLED the pages render exactly as before (this returns null
 * before reading anything).
 *
 * Shown only when ALL hold:
 *   PRICE_FORM_ENABLED=1, the page language is in PRICE_FORM_LOCALES
 *   (comma list, default "en"), the tour is private (not tourMode 'group' —
 *   group tours are booked on Sawa), not priced per car (transfers), has an
 *   autouraSlug, and the feed says status 'available'.
 * Anything else (on_request, feed down, bad payload) → null → today's page.
 *
 * TODO(owner, ES/JA): our ES/JA pages charge more for a Spanish/Japanese-
 * speaking guide (tour.guideLanguagePrices). Owner decision 29 Nov: Autoura
 * carries the price per guide language and the site adds no supplement; the
 * feed is asked for the page language (?lang=). Until Autoura serves per-
 * language rates, keep PRICE_FORM_LOCALES=en; then set it to "en,es,ja".
 *
 * Dev only: AUTOURA_SLUG_OVERRIDES="<sanity-en-slug>=<feed-slug>,…" gives a
 * tour an Autoura slug without writing Sanity. Read only while
 * AUTOURA_FEED_MOCK_DIR is active (never in production).
 */

export interface TourPricing {
  bands: Band[];
  /** Lowest 1–8 adult band: the page's "From". */
  fromEur: number;
  seasons: Season[];
  /** Show "peak dates may cost more": the calendar has seasons, or it could
   *  not be read (then a chosen date is never priced as ordinary-for-sure). */
  peakNote: boolean;
}

interface TourLike {
  tourMode?: string | null;
  priceBasis?: string | null;
  autouraSlug?: string | null;
  enSlug?: string | null;
  /** Synced from Autoura's pricing engine for this page's guide language (1 Dec 2026). */
  groupBands?: Band[] | null;
}


export function priceFormEnabled(locale: string): boolean {
  if (process.env.PRICE_FORM_ENABLED !== '1') return false;
  const locales = (process.env.PRICE_FORM_LOCALES ?? 'en')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return locales.includes(locale);
}

function slugOverride(enSlug: string | null | undefined): string | null {
  if (!enSlug || !feedMockActive()) return null;
  for (const pair of (process.env.AUTOURA_SLUG_OVERRIDES ?? '').split(',')) {
    const [from, to] = pair.split('=').map((s) => s?.trim());
    if (from === enSlug && to) return to;
  }
  return null;
}

export async function getTourPricing(tour: TourLike, locale: string): Promise<TourPricing | null> {
  if (tour.tourMode === 'group' || tour.priceBasis === 'perCar') return null;
  // Owner, 1 Dec 2026: show the prices Autoura's engine already computes, now, in every language that has them
  // (scripts/autoura/sync-group-prices.mjs writes them per guide language). No flag: a tour with no synced bands
  // for this language keeps today's page. Peak calendar: Autoura has no seasons for Travel2Egypt yet.
  const synced = usableBands(tour.groupBands);
  if (synced) {
    const from = fromPrice(synced);
    if (from !== null) {
      const seasons = priceFormEnabled(locale) ? await getFeedSeasons() : null;
      const list: Season[] = (seasons?.seasons ?? []).map((s) => ({
        name: s.name,
        upliftPercent: s.upliftPercent,
        ranges: s.ranges.map((r) => ({ start: r.start, end: r.end })),
      }));
      // peakNote stays on: Christmas, New Year and Easter cost more (owner, 14 Nov) even before Autoura has a calendar.
      return { bands: synced, fromEur: from, seasons: list, peakNote: true };
    }
  }
  if (!priceFormEnabled(locale)) return null;
  const slug = tour.autouraSlug || slugOverride(tour.enSlug);
  if (!slug) return null;
  const [price, seasons] = await Promise.all([getFeedTourPrice(slug, locale), getFeedSeasons()]);
  if (!price || price.status !== 'available') return null;
  const from = fromPrice(price.bands);
  if (from === null) return null;
  const list: Season[] = (seasons?.seasons ?? []).map((s) => ({
    name: s.name,
    upliftPercent: s.upliftPercent,
    ranges: s.ranges.map((r) => ({ start: r.start, end: r.end })),
  }));
  return { bands: price.bands, fromEur: from, seasons: list, peakNote: seasons === null || list.length > 0 };
}
