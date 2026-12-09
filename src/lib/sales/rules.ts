/**
 * Sale prices on the website (stage 2 of tour discounts, 9 Dec 2026). Pure:
 * no I/O, EUR in and EUR out. The sales come from Autoura's data feed
 * (/api/publish/feed/v1/sales), which has already checked that a sale never
 * goes below cost and that a tour was in no other sale in the 30 days before.
 *
 * The owner's rules, and how they are kept here:
 * - A fair "was" price: the price before the sale must have been the tour's
 *   price for the 30 days before the sale started. If it was raised in that
 *   time, the tour shows no sale; if it was lowered, today's price is already
 *   the lowest of those days, so it is the "was" price (fairWasPrice).
 * - Never on a peak-season date: a date inside a peak season is priced
 *   without the sale (the calculator and the form say so).
 * - The sale price ends with the sale (startsAt <= now < endsAt).
 * - Two sales never add up: the better one for the visitor wins.
 * - Children pay half the adult price, so their price moves the same way.
 */

export interface SiteSale {
  id: string;
  name: string;
  kind: 'percent' | 'fixed';
  /** A percentage, or EUR off each adult's per-person price. */
  value: number;
  /** Both included, YYYY-MM-DD (the company's days). */
  startsOn: string;
  endsOn: string;
  /** ISO moments: shown from startsAt, until (not including) endsAt. */
  startsAt: string;
  endsAt: string;
  travelFrom: string | null;
  travelTo: string | null;
  /** Fixed amounts: the lowest per-person price (EUR) the amount may come off. */
  minPrice: number | null;
}

/** The days before a sale the "was" price must have held. */
export const FAIR_PRICE_DAYS = 30;
/** A countdown only in the sale's last days (plan §6). */
export const COUNTDOWN_DAYS = 7;

const cents = (n: number) => Math.round(n * 100) / 100;

export function isLive(sale: Pick<SiteSale, 'startsAt' | 'endsAt'>, now: Date): boolean {
  const t = now.getTime();
  return Date.parse(sale.startsAt) <= t && t < Date.parse(sale.endsAt);
}

/** Whether a departure date is one the sale is for. No date yet: yes, and the page names the dates. */
export function coversDate(sale: Pick<SiteSale, 'travelFrom' | 'travelTo'>, date: string | null | undefined): boolean {
  if (!date) return true;
  return (!sale.travelFrom || date >= sale.travelFrom) && (!sale.travelTo || date <= sale.travelTo);
}

/** One per-person price with the sale off it; null when the sale does not apply to it. */
export function saleOff(eur: number, sale: Pick<SiteSale, 'kind' | 'value' | 'minPrice'>): number | null {
  if (!(eur > 0) || !(sale.value > 0)) return null;
  if (sale.kind === 'percent') return sale.value < 100 ? cents(eur * (1 - sale.value / 100)) : null;
  if (sale.minPrice === null || eur < sale.minPrice) return null;
  const now = cents(eur - sale.value);
  return now > 0 ? now : null;
}

/** The better sale for a price (more off; the same: the one that lasts longer), with the price. */
export function bestSale<S extends SiteSale>(eur: number, sales: readonly S[]): { sale: S; now: number } | null {
  let best: { sale: S; now: number } | null = null;
  for (const sale of sales) {
    const now = saleOff(eur, sale);
    if (now === null) continue;
    if (!best || now < best.now || (now === best.now && sale.endsAt > best.sale.endsAt)) best = { sale, now };
  }
  return best;
}

/** A price as it was recorded on a day: per adult for 1–8 adults (null = no price), and the "from". */
export interface PriceRecord {
  /** YYYY-MM-DD, the day it was first seen at this price. */
  since: string;
  perAdult: Array<number | null>;
}

const shift = (day: string, days: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/**
 * The 30-day rule for one tour in one language. `history` is every price the
 * tour had, oldest first; `current` is today's. The sale may show its "was"
 * price when the price in force on every day from 30 days before the sale
 * until today was never below today's, for every group size. Otherwise: why
 * not, and from which day it could (a raise: 30 days after it).
 */
export function fairWasPrice(
  history: readonly PriceRecord[],
  current: Array<number | null>,
  startsOn: string,
): { ok: true } | { ok: false; reason: 'no_history' | 'raised'; from: string | null } {
  const windowStart = shift(startsOn, -FAIR_PRICE_DAYS);
  const sorted = [...history].sort((a, b) => a.since.localeCompare(b.since));
  // The record in force at the window's start, and every one after it.
  let first = -1;
  sorted.forEach((r, i) => {
    if (r.since <= windowStart) first = i;
  });
  if (first < 0) return { ok: false, reason: 'no_history', from: sorted[0] ? shift(sorted[0].since, FAIR_PRICE_DAYS) : null };
  // The last record must be today's price: a change not recorded yet counts as a raise until it is.
  const last = sorted[sorted.length - 1];
  if (last.perAdult.length !== current.length || last.perAdult.some((p, i) => p !== current[i])) {
    return { ok: false, reason: 'raised', from: null };
  }
  // The last price in the window below today's, for any group size: the sale can show 30 days after it ended.
  let lowerAt = -1;
  for (let i = first; i < sorted.length; i++) {
    const r = sorted[i];
    if (current.some((now, k) => now !== null && typeof r.perAdult[k] === 'number' && (r.perAdult[k] as number) < now)) lowerAt = i;
  }
  if (lowerAt >= 0) return { ok: false, reason: 'raised', from: shift(sorted[lowerAt + 1].since, FAIR_PRICE_DAYS) };
  return { ok: true };
}

/** Whole days left until the sale ends (1 on its last day); the page counts down only in the last 7. */
export function daysLeft(sale: Pick<SiteSale, 'endsAt'>, now: Date): number {
  return Math.max(0, Math.ceil((Date.parse(sale.endsAt) - now.getTime()) / 86_400_000));
}

const longEn = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * The sale in one line, in English, for the team (email and Autoura): what
 * it took off, until when, and whether the date asked for is one it covers.
 */
export function saleLine(sale: SiteSale, asked: { startDate: string | null; travelMonth: string | null }): string {
  const off = sale.kind === 'percent' ? `${sale.value}% off` : `EUR ${sale.value} off each adult`;
  const parts = [`${sale.name}: ${off}, book by ${longEn(sale.endsOn)}`];
  if (sale.travelFrom || sale.travelTo) {
    parts.push(`for trips ${sale.travelFrom ? `from ${longEn(sale.travelFrom)} ` : ''}${sale.travelTo ? `up to ${longEn(sale.travelTo)}` : ''}`.trim());
  }
  const date = asked.startDate ?? (asked.travelMonth ? `${asked.travelMonth}-01` : null);
  const lastOfMonth = asked.travelMonth && !asked.startDate ? (() => {
    const [y, m] = asked.travelMonth.split('-').map(Number);
    return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  })() : date;
  if (date && lastOfMonth && !coversDate(sale, date) && !coversDate(sale, lastOfMonth)) parts.push('the date asked for is outside the sale\'s travel dates');
  parts.push('not on peak-season dates');
  return parts.join('; ');
}
