import 'server-only';

import { z } from 'zod';

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { feedMockActive, getJson } from '@/lib/autoura/feed';
import { bandFor, MAX_ADULTS, usableBands, type Band } from '@/lib/pricing/travellers';
import { conciergeDb } from '@/lib/supabase/server';
import { sharedFetch } from '@/sanity/lib/sharedFetch';
import { bestSale, fairWasPrice, isLive, type PriceRecord, type SiteSale } from './rules';

/**
 * The sales the site shows (stage 2 of tour discounts, 9 Dec 2026).
 *
 * Off switch: with no AUTOURA_FEED_URL / AUTOURA_FEED_KEY (and no dev mock)
 * the feed cannot be read and no sale shows anywhere. Nothing is shown either
 * until the price record (migration 0015, /api/admin/price-record) is 30 days
 * old for a tour.
 *
 * A sale reaches a tour page when all hold:
 * - Autoura sends it (started in Settings → Sales and discounts, on today,
 *   never below cost, the tour in no other sale in the 30 days before);
 * - the tour's page carries the Autoura code it was priced from
 *   (groupPricesSource, written by scripts/autoura/sync-group-prices.mjs), is
 *   private and per person, and has usable bands in this language;
 * - a fixed amount is in EUR (the site's prices are in EUR);
 * - the tour's recorded price was not lower than today's at any time in the
 *   30 days before the sale (rules.fairWasPrice).
 */

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const salesSchema = z.object({
  timeZone: z.string(),
  sales: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1).max(80),
      kind: z.enum(['percent', 'fixed']),
      value: z.number().positive(),
      currency: z.string().nullable(),
      startsOn: day,
      endsOn: day,
      startsAt: z.string(),
      endsAt: z.string(),
      travelFrom: day.nullable(),
      travelTo: day.nullable(),
      minPrice: z.number().positive().nullable(),
      tours: z.array(z.object({ code: z.string() })),
    }),
  ),
});

/** Sales change rarely, but a sale must start and end on time: the feed is read at most every 5 minutes. */
const SALES_REVALIDATE = 300;

async function feedSales(): Promise<z.infer<typeof salesSchema> | null> {
  try {
    const parsed = salesSchema.safeParse(await getJson('sales', ['sales.json'], SALES_REVALIDATE));
    if (!parsed.success) throw new Error(`unexpected payload: ${parsed.error.issues[0]?.message ?? 'invalid'}`);
    return parsed.data;
  } catch (err) {
    console.warn('[sales] feed:', err instanceof Error ? err.message : err);
    return null;
  }
}

interface PricedTour {
  code: string;
  slugs: Record<string, string>;
  bands: Record<string, Band[]>;
}

/** Every tour page priced from an Autoura tour (synced bands), by code. Cached like the menu prices. */
export async function pricedTours(): Promise<PricedTour[]> {
  const rows = await sharedFetch<Array<{
    source?: string;
    slugs?: Array<{ _key?: string; s?: string }>;
    groupPrices?: Array<{ lang?: string; bands?: Band[] }>;
  }>>(
    `*[_type == "tour" && defined(groupPricesSource) && coalesce(tourMode, "") != "group" && coalesce(priceBasis, "") != "perCar"]{
      "source": groupPricesSource,
      "slugs": slug[]{ _key, "s": value.current },
      groupPrices[]{ lang, bands[]{ minPax, maxPax, perPerson } }
    }`,
  );
  return (rows ?? []).flatMap((r) => {
    const code = (r.source ?? '').split('·')[0].trim();
    if (!code) return [];
    const slugs = Object.fromEntries((r.slugs ?? []).filter((x) => x._key && x.s).map((x) => [x._key as string, x.s as string]));
    if (!slugs.en) return [];
    const bands: Record<string, Band[]> = {};
    for (const g of r.groupPrices ?? []) {
      const ok = g.lang ? usableBands(g.bands) : null;
      if (ok) bands[g.lang as string] = ok;
    }
    return [{ code, slugs, bands }];
  });
}

/** Per adult for 1 to 8 adults (EUR), as the record keeps it. */
export function perAdult(bands: Band[]): Array<number | null> {
  return Array.from({ length: MAX_ADULTS }, (_, i) => bandFor(bands, i + 1)?.perPerson ?? null);
}

async function priceHistory(slugsEn: string[], locale: string): Promise<Map<string, PriceRecord[]>> {
  const out = new Map<string, PriceRecord[]>();
  if (!slugsEn.length) return out;
  // Dev only, with the feed fixtures (never in production): tour-prices.json in AUTOURA_FEED_MOCK_DIR,
  // { "<en slug>": { "<locale>": [{ "since": "YYYY-MM-DD", "perAdult": [...] }] } }.
  if (feedMockActive()) {
    const all = JSON.parse(await readFile(path.join(process.env.AUTOURA_FEED_MOCK_DIR as string, 'tour-prices.json'), 'utf8').catch(() => '{}')) as Record<string, Record<string, PriceRecord[]>>;
    for (const slug of slugsEn) if (all[slug]?.[locale]) out.set(slug, all[slug][locale]);
    return out;
  }
  const { data, error } = await conciergeDb()
    .from('tour_prices')
    .select('slug_en, per_adult, since')
    .eq('locale', locale)
    .in('slug_en', slugsEn)
    .order('since');
  if (error) throw new Error(`price record: ${error.message}`);
  for (const r of data ?? []) {
    const list = out.get(r.slug_en) ?? [];
    list.push({ since: r.since, perAdult: r.per_adult });
    out.set(r.slug_en, list);
  }
  return out;
}

/** A sale on one tour page, as the browser gets it. */
export interface TourSale {
  /** The tour's slugs in every language (cards link by the English one, pages by their own). */
  slugs: string[];
  sale: SiteSale;
}

/** The sales on now for this language's pages; [] when anything is missing. */
export async function siteSales(locale: string, now = new Date()): Promise<TourSale[]> {
  const feed = await feedSales();
  if (!feed?.sales.length) return [];
  const sales = feed.sales.filter((s) => isLive(s, now) && (s.kind === 'percent' || (s.currency === 'EUR' && s.minPrice !== null)));
  if (!sales.length) return [];
  try {
    const tours = await pricedTours();
    const byCode = new Map(tours.map((t) => [t.code, t]));
    const wanted = new Set(sales.flatMap((s) => s.tours.map((t) => t.code)));
    const inSale = [...wanted].map((c) => byCode.get(c)).filter((t): t is PricedTour => !!t && !!t.bands[locale]);
    const history = await priceHistory(inSale.map((t) => t.slugs.en), locale);
    const out: TourSale[] = [];
    for (const s of sales) {
      const sale: SiteSale = {
        id: s.id, name: s.name, kind: s.kind, value: s.value, startsOn: s.startsOn, endsOn: s.endsOn,
        startsAt: s.startsAt, endsAt: s.endsAt, travelFrom: s.travelFrom, travelTo: s.travelTo, minPrice: s.minPrice,
      };
      for (const { code } of s.tours) {
        const t = byCode.get(code);
        const bands = t?.bands[locale];
        if (!t || !bands) continue;
        const fair = fairWasPrice(history.get(t.slugs.en) ?? [], perAdult(bands), s.startsOn);
        if (!fair.ok) continue;
        out.push({ slugs: [...new Set(Object.values(t.slugs))], sale });
      }
    }
    return out;
  } catch (err) {
    console.warn('[sales]', err instanceof Error ? err.message : err);
    return [];
  }
}

/** The sale on one tour now (the better one, at its "from" price), for the enquiry; null when none. */
export async function saleForTour(slug: string | null, locale: string, fromEur: number | null): Promise<SiteSale | null> {
  if (!slug) return null;
  const sales = (await siteSales(locale)).filter((x) => x.slugs.includes(slug)).map((x) => x.sale);
  if (!sales.length) return null;
  return (fromEur ? bestSale(fromEur, sales)?.sale : null) ?? sales[0];
}
