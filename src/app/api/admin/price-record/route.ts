import { NextResponse, type NextRequest } from 'next/server';

import { routing } from '@/i18n/routing';
import { perAdult, pricedTours } from '@/lib/sales/server';
import { conciergeDb } from '@/lib/supabase/server';

/**
 * GET /api/admin/price-record: writes down each Autoura-priced tour's price,
 * per language, when it differs from the last one written (migration 0015).
 * A sale shows its "was" price only once the record proves the price was not
 * lower in the 30 days before the sale (src/lib/sales/rules.ts).
 *
 * Daily from .github/workflows/price-record.yml, and safe to run any time.
 * Protected by `Authorization: Bearer ${CRON_SECRET}` like /api/admin/digest.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const cairoToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: 'cron_secret_unset' }, { status: 500 });
  if (!timingSafeEqual(req.headers.get('authorization') ?? '', `Bearer ${secret}`)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const db = conciergeDb();
  const today = cairoToday();
  const tours = await pricedTours();
  let written = 0;
  let same = 0;
  for (const locale of routing.locales) {
    const priced = tours.filter((t) => t.bands[locale]);
    const { data, error } = await db
      .from('tour_prices')
      .select('slug_en, per_adult, since')
      .eq('locale', locale)
      .in('slug_en', priced.map((t) => t.slugs.en))
      .order('since');
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const last = new Map<string, Array<number | null>>();
    for (const r of data ?? []) last.set(r.slug_en, r.per_adult);
    const rows = priced
      .map((t) => ({ slug_en: t.slugs.en, locale, per_adult: perAdult(t.bands[locale]), since: today }))
      .filter((r) => {
        const before = last.get(r.slug_en);
        const unchanged = before && JSON.stringify(before) === JSON.stringify(r.per_adult);
        if (unchanged) same++;
        return !unchanged;
      });
    if (rows.length) {
      // A second change on the same day replaces that day's row.
      const { error: e } = await db.from('tour_prices').upsert(rows, { onConflict: 'slug_en,locale,since' });
      if (e) return NextResponse.json({ error: e.message }, { status: 500 });
      written += rows.length;
    }
  }
  return NextResponse.json({ ok: true, day: today, tours: tours.length, written, unchanged: same });
}
