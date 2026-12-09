import 'server-only';

import { getFeedSeasons, getJson } from '@/lib/autoura/feed';
import { pricedTours } from './server';
import { couponAnswer, inPeak, normalizeCode, type CouponAnswer } from './coupon-rules';

/**
 * Does a code work for this tour page (its English or local slug; none for a
 * general enquiry) and departure? Asks Autoura each time, never cached: a
 * coupon can be used up or stopped at any moment. src/lib/sales/coupon-rules.ts.
 */
export async function checkCoupon(raw: unknown, slug: string | null, date: string | null): Promise<CouponAnswer> {
  const code = normalizeCode(raw);
  if (!code) return { valid: false, reason: 'unknown' };
  try {
    const tours = slug ? await pricedTours() : [];
    const tourCodes = tours.filter((t) => Object.values(t.slugs).includes(slug as string)).map((t) => t.code);
    const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
    const query = new URLSearchParams({ code, ...(tourCodes.length ? { tours: tourCodes.join(',') } : {}), ...(day ? { date: day } : {}) });
    const [answer, seasons] = await Promise.all([
      getJson(`coupon?${query}`, ['coupon.json'], 0),
      day ? getFeedSeasons() : null,
    ]);
    return couponAnswer(answer, inPeak(seasons?.seasons ?? [], day));
  } catch (err) {
    console.warn('[coupon]', err instanceof Error ? err.message : err);
    return { valid: false, reason: 'unavailable' };
  }
}
