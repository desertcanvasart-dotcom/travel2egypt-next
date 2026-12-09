import 'server-only';

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

/**
 * Autoura publish data feed (server to server only). Prices for the price
 * calculator come from here: the tour's approved per-person bands and the
 * agency's peak-season calendar. Contract: autoura-saas lib/publish/contract.ts
 * (tourFactsSchema.price, feedSeasonsSchema), routes app/api/publish/feed/v1/**.
 *
 * - AUTOURA_FEED_URL  base URL of the Autoura app (no trailing /api/...).
 * - AUTOURA_FEED_KEY  the site's feed key (apf_…). Never sent to the browser:
 *                     this module is server-only.
 * - AUTOURA_FEED_MOCK_DIR (dev only, refused in production): read JSON
 *   fixtures instead of the network — tours/<slug>.<lang>.json (or
 *   tours/<slug>.json) and seasons.json.
 *
 * Cached in the Next data cache for an hour (tag 'autoura-feed'); the feed
 * rate limit is ~100/min. Any error, timeout or unexpected payload returns
 * null with a console.warn, and the page renders as it does without the feed.
 *
 * Guide language (owner, 29 Nov 2026): "Autoura should carry a price per guide
 * language." The price is requested for the PAGE's language (?lang=<locale>)
 * and the returned bands are taken as that guide language's rate — the website
 * adds no supplement of its own. Today's contract has one rate for every
 * language; ES/JA stay off (PRICE_FORM_LOCALES, default "en") until Autoura
 * serves per-language rates, then adding es,ja to PRICE_FORM_LOCALES is the
 * whole switch.
 */

const TIMEOUT_MS = 4000;
const REVALIDATE = 3600;

const money = z.number().positive().finite();
const band = z.object({ minPax: z.number().int().positive(), maxPax: z.number().int().positive(), perPerson: money });

// Only what the site uses. Objects are not .strict(): unknown keys a later
// contract version adds (e.g. a per-guide-language price) are tolerated and
// ignored, so an Autoura deploy ahead of this site never breaks the page.
const priceSchema = z.object({
  status: z.enum(['available', 'on_request']),
  currency: z.string().regex(/^[A-Z]{3}$/),
  fromPrice: money.nullable(),
  bands: z.array(band),
});
const tourSchema = z.object({
  slug: z.string(),
  facts: z.object({ price: priceSchema }).nullable(),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const seasonsSchema = z.object({
  asOf: isoDate,
  seasons: z.array(
    z.object({
      name: z.string(),
      upliftPercent: z.number().positive().max(200),
      ranges: z.array(z.object({ start: isoDate, end: isoDate, label: z.string().nullable() })),
    }),
  ),
});

export type FeedBand = z.infer<typeof band>;
export interface FeedTourPrice {
  status: 'available' | 'on_request';
  currency: string;
  fromPrice: number | null;
  bands: FeedBand[];
}
export type FeedSeasons = z.infer<typeof seasonsSchema>;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function mockDir(): string | null {
  const dir = process.env.AUTOURA_FEED_MOCK_DIR;
  if (!dir) return null;
  if (process.env.NODE_ENV === 'production') {
    console.warn('[autoura-feed] AUTOURA_FEED_MOCK_DIR is ignored in production');
    return null;
  }
  return dir;
}

/** True when fixtures are in use (dev only) — gates AUTOURA_SLUG_OVERRIDES. */
export function feedMockActive(): boolean {
  return mockDir() !== null;
}

async function readMock(dir: string, files: string[]): Promise<unknown> {
  for (const f of files) {
    try {
      return JSON.parse(await readFile(path.join(dir, f), 'utf8'));
    } catch {
      // try the next name
    }
  }
  throw new Error(`no fixture (${files.join(' | ')})`);
}

export async function getJson(pathAndQuery: string, mockFiles: string[], revalidate = REVALIDATE): Promise<unknown> {
  const dir = mockDir();
  if (dir) return readMock(dir, mockFiles);
  const base = process.env.AUTOURA_FEED_URL;
  const key = process.env.AUTOURA_FEED_KEY;
  if (!base || !key) throw new Error('AUTOURA_FEED_URL / AUTOURA_FEED_KEY not set');
  const res = await fetch(`${base.replace(/\/+$/, '')}/api/publish/feed/v1/${pathAndQuery}`, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    // 0: asked each time (a coupon can be used up or stopped at any moment).
    ...(revalidate === 0 ? { cache: 'no-store' as const } : { next: { revalidate, tags: ['autoura-feed'] } }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** The tour's public rate for this page language, or null (use today's page). */
export async function getFeedTourPrice(slug: string, lang: string): Promise<FeedTourPrice | null> {
  if (!SLUG.test(slug)) return null;
  try {
    const raw = await getJson(`tours/${slug}?lang=${encodeURIComponent(lang)}`, [`tours/${slug}.${lang}.json`, `tours/${slug}.json`]);
    const parsed = tourSchema.safeParse(raw);
    if (!parsed.success) throw new Error(`unexpected payload: ${parsed.error.issues[0]?.message ?? 'invalid'}`);
    const price = parsed.data.facts?.price;
    if (!price) return null;
    // Per guide language: when Autoura ships a language-specific price it will
    // be read HERE (a field on facts.price, name not yet in the contract). Until
    // then the bands for ?lang=<locale> are the rate, as the contract defines.
    if (price.status !== 'available') return { status: 'on_request', currency: price.currency, fromPrice: null, bands: [] };
    if (price.currency !== 'EUR') throw new Error(`currency ${price.currency} (the site prices in EUR)`);
    const bands = [...price.bands].sort((a, b) => a.minPax - b.minPax);
    if (bands.length === 0) throw new Error('available price without bands');
    return { status: 'available', currency: price.currency, fromPrice: price.fromPrice, bands };
  } catch (err) {
    console.warn(`[autoura-feed] tour ${slug} (${lang}):`, err instanceof Error ? err.message : err);
    return null;
  }
}

/** The agency's peak calendar (seasons with an uplift), or null. */
export async function getFeedSeasons(): Promise<FeedSeasons | null> {
  try {
    const parsed = seasonsSchema.safeParse(await getJson('seasons', ['seasons.json']));
    if (!parsed.success) throw new Error(`unexpected payload: ${parsed.error.issues[0]?.message ?? 'invalid'}`);
    return parsed.data;
  } catch (err) {
    console.warn('[autoura-feed] seasons:', err instanceof Error ? err.message : err);
    return null;
  }
}
