/**
 * Coupon codes (tour sales stage 4). A coupon is made in Autoura (Settings ›
 * Sales and discounts › New coupon). The visitor types its code on the
 * enquiry form; the site's server asks Autoura whether it works for this tour
 * and date (feed/v1/coupon), and adds the one rule Autoura leaves to the site:
 * never on a peak-season date. The discount is taken off in the quote: the
 * site never shows a coupon as a "was" price. Pure: coupon.ts asks.
 */

export type CouponReason = 'unknown' | 'not_on' | 'tour' | 'date' | 'used_up' | 'peak' | 'unavailable';

export type CouponAnswer =
  | {
      valid: true;
      code: string;
      name: string;
      kind: 'percent' | 'fixed';
      value: number;
      currency: string | null;
      endsOn: string;
      travelFrom: string | null;
      travelTo: string | null;
    }
  | { valid: false; reason: CouponReason };

/** A code as typed, the way Autoura keeps it: capitals, no spaces. Null when it cannot be one. */
export function normalizeCode(raw: unknown): string | null {
  const code = String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
  return /^[A-Z0-9][A-Z0-9-]{2,29}$/.test(code) ? code : null;
}

export interface PeakSeason {
  ranges: Array<{ start: string; end: string }>;
}

/** Whether a departure (YYYY-MM-DD) is inside one of the peak seasons. */
export function inPeak(seasons: readonly PeakSeason[], date: string | null): boolean {
  if (!date) return false;
  return seasons.some((s) => s.ranges.some((r) => date >= r.start && date <= r.end));
}

/** Autoura's answer, with the peak rule on top; anything unexpected is "unavailable". */
export function couponAnswer(raw: unknown, peak: boolean): CouponAnswer {
  const a = (raw ?? {}) as Record<string, unknown>;
  if (a.valid === false) {
    const reason = a.reason;
    return { valid: false, reason: reason === 'not_on' || reason === 'tour' || reason === 'date' || reason === 'used_up' ? reason : 'unknown' };
  }
  const ok =
    a.valid === true && typeof a.code === 'string' && typeof a.name === 'string' && (a.kind === 'percent' || a.kind === 'fixed') &&
    typeof a.value === 'number' && a.value > 0 && typeof a.endsOn === 'string' && (a.kind === 'percent' || typeof a.currency === 'string');
  if (!ok) return { valid: false, reason: 'unavailable' };
  if (peak) return { valid: false, reason: 'peak' };
  const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  return {
    valid: true, code: a.code as string, name: a.name as string, kind: a.kind as 'percent' | 'fixed', value: a.value as number,
    currency: a.kind === 'fixed' ? (a.currency as string) : null, endsOn: a.endsOn as string,
    travelFrom: day(a.travelFrom), travelTo: day(a.travelTo),
  };
}

/** The coupon in one English line, for the team's email and Autoura. */
export function couponLine(code: string, a: CouponAnswer): string {
  if (!a.valid) return `${code} (does not work: ${a.reason.replace('_', ' ')})`;
  const off = a.kind === 'percent' ? `${a.value}% off` : `${a.currency} ${a.value} off per person`;
  return `${a.code}: ${a.name}, ${off}. Not on peak-season dates.`;
}
