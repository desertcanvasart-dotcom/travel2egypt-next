import { NextResponse, type NextRequest } from 'next/server';

import { assertSameOrigin } from '@/lib/http/sameOrigin';
import { enforceExpensive } from '@/lib/concierge/rateLimit';
import { hashedIp } from '@/lib/concierge/ipHash';
import { conciergeDb } from '@/lib/supabase/server';
import { checkCoupon } from '@/lib/sales/coupon';
import { feedMockActive } from '@/lib/autoura/feed';

/**
 * POST /api/coupon { code, slug?, date? } — the enquiry form's "Have a code?"
 * box (tour sales stage 4). Answers that one code only:
 * { valid: true, name, kind, value, currency, endsOn, travelFrom, travelTo } | { valid: false, reason }.
 * Ten tries an hour per visitor, so codes cannot be guessed; Autoura has its own limit too.
 */
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const crossOrigin = assertSameOrigin(req);
  if (crossOrigin) return crossOrigin;
  const body = (await req.json().catch(() => null)) as { code?: unknown; slug?: unknown; date?: unknown } | null;
  if (!body) return NextResponse.json({ error: 'invalid_json' }, { status: 400 });

  // Dev only, with the feed fixtures (never in production): no limiter, so a local check writes nothing.
  if (!feedMockActive()) try {
    const ipHash = await hashedIp(req);
    if (ipHash) {
      const limit = await enforceExpensive(conciergeDb(), 'coupon', `ip:${ipHash}`);
      if (!limit.ok) {
        return NextResponse.json(
          { error: 'rate_limited', retryAfter: limit.retryAfterSeconds },
          { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
        );
      }
    }
  } catch (err) {
    // Without the limiter a code is not checked: guessing must stay slow.
    console.error('[coupon] rate limiter unavailable:', err);
    return NextResponse.json({ valid: false, reason: 'unavailable' });
  }

  const slug = typeof body.slug === 'string' && /^[a-z0-9-]{1,200}$/.test(body.slug) ? body.slug : null;
  const date = typeof body.date === 'string' ? body.date : null;
  const answer = await checkCoupon(body.code, slug, date);
  return NextResponse.json(answer, { headers: { 'cache-control': 'no-store' } });
}
