import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

import { requireAdminSession } from '@/lib/admin/guard';
import { ADS_WINDOW_DAYS, adsCsv, type AdsLeadRow } from '@/lib/admin/adsConversions';
import { conciergeDb } from '@/lib/supabase/server';

/**
 * GET /api/admin/ads-conversions — enquiries from Google Ads clicks, last 90
 * days, as the CSV Google Ads imports. Open to a signed-in admin, or to Google's
 * scheduled fetch with the username and password set in ADS_UPLOAD_USER and
 * ADS_UPLOAD_PASSWORD (Basic auth; off while either is unset).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

function basicAuthOk(req: NextRequest): boolean {
  const user = process.env.ADS_UPLOAD_USER;
  const pass = process.env.ADS_UPLOAD_PASSWORD;
  if (!user || !pass) return false;
  const h = req.headers.get('authorization') ?? '';
  if (!h.startsWith('Basic ')) return false;
  const decoded = Buffer.from(h.slice(6), 'base64').toString('utf8');
  const i = decoded.indexOf(':');
  if (i < 0) return false;
  return same(decoded.slice(0, i), user) && same(decoded.slice(i + 1), pass);
}

export async function GET(req: NextRequest) {
  if (!basicAuthOk(req)) {
    const gate = await requireAdminSession();
    if (gate instanceof NextResponse) return gate;
  }
  const since = new Date(Date.now() - ADS_WINDOW_DAYS * 86_400_000).toISOString();
  const { data, error } = await conciergeDb()
    .from('leads')
    // '*' so the file still builds before migration 0016 (no ads_consent column = nobody included).
    .select('*')
    .gte('created_at', since)
    .not('utm->>gclid', 'is', null)
    .limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const name = process.env.ADS_CONVERSION_NAME?.trim() || 'Enquiry';
  const csv = adsCsv((data ?? []) as unknown as AdsLeadRow[], name);
  return new NextResponse(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="google-ads-enquiries_${new Date().toISOString().slice(0, 10)}.csv"`,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}
