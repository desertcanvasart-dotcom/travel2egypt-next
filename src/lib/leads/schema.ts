import { JOURNEY_KEYS, type JourneyKey } from '@/lib/journeys/registry';
import { normalizeCode } from '@/lib/sales/coupon-rules';
/**
 * Itinerary-request lead (homepage rebuild, 2026-11-08) — the shape the short
 * form posts to /api/lead, and its validation. Pure: unit-tested, and shared
 * by the client form (types) and the route (normalizeLead).
 *
 * The form is deliberately short (spec §9): when, how long, who, budget,
 * contact. A day-tour "Check this date" request reuses it with an exact date
 * and party size instead of the trip-planning fields.
 */

export const LEAD_SOURCES = [
  'home_hero',
  'home_footer',
  'header',
  'mobile_bar',
  'tour_card',
  'day_tour_card',
  'quick_finder',
  'nile_cruises',
  'plan_page',
  'product_panel',
  'product_mid',
  'product_end',
  'packages_hub',
  'day_tour_hub',
  // Day-tour city pages aligned with the theme pages (2026-11-15)
  'city_hub_hero',
  // Nav rebuild (2026-11-10)
  'nav_menu',
  'mobile_menu',
  'footer_band',
  'footer',
  // Journey pages Phase A (2026-11-10)
  'journey_facts',
  'journey_end',
  'journeys_index',
  // Small-group hub (2026-11-10)
  'small_group_hero',
  'small_group_card',
  'small_group_end',
  // Product page right column (2026-11-11)
  'product_sticky_card',
  'product_hero',
  'product_options',
  // Package theme pages aligned with the packages hub (2026-11-15)
  'theme_hub',
  'theme_hero',
  'theme_end',
  // "Design your own Egypt" planner (2026-12-06)
  'planner',
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

/** What the enquiry is about, beyond kind (2026-11-10): leads.enquiry_type. */
export const ENQUIRY_TYPES = ['small_group', 'custom_route'] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

export const DAY_BANDS = ['3-5', '6-9', '10-14', '15+'] as const;
export type DayBand = (typeof DAY_BANDS)[number];

/** Product length → the form's day band (fix round 1, item 7). Under 3 days → ''. */
export function dayBandFor(days?: number | null): DayBand | '' {
  if (typeof days !== 'number' || !Number.isFinite(days) || days < 3) return '';
  if (days <= 5) return '3-5';
  if (days <= 9) return '6-9';
  if (days <= 14) return '10-14';
  return '15+';
}

export const BUDGET_BANDS = ['lt1500', '1500-2500', '2500-4000', '4000+'] as const;
export type BudgetBand = (typeof BUDGET_BANDS)[number];

export const BUDGET_LABELS: Record<BudgetBand, string> = {
  lt1500: 'Under $1,500',
  '1500-2500': '$1,500–2,500',
  '2500-4000': '$2,500–4,000',
  '4000+': '$4,000+',
};

export interface LeadInput {
  source: LeadSource;
  /** 'trip' = plan-a-trip form; 'day_tour' = check a date for one day tour. */
  kind: 'trip' | 'day_tour';
  locale: string;
  email: string;
  whatsapp: string | null;
  /** YYYY-MM when the visitor picked a month. */
  travelMonth: string | null;
  /** YYYY-MM-DD — exact start date (trip) or the tour date (day tour). */
  startDate: string | null;
  endDate: string | null;
  days: DayBand | null;
  adults: number;
  children: number;
  childAges: string | null;
  budget: BudgetBand | null;
  notes: string | null;
  tourSlug: string | null;
  tourTitle: string | null;
  pagePath: string | null;
  utm: Record<string, string>;
  /** Day-tour estimate shown to the visitor, if any, in `estimatedCurrency`. */
  estimatedTotal: number | null;
  /** ISO code of the estimate (the viewer's display currency); USD when absent. */
  estimatedCurrency: string | null;
  /** A coupon code the visitor typed (tour sales stage 4); the route checks it again with Autoura. */
  coupon: string | null;
  /** Journey the form opened from, and its style-question answer (Phase A). */
  journey: JourneyKey | null;
  /** 2026-11-10 attribution: the form/button (= source), the hub or interest it
   *  opened with, the visit's first page and the external referrer domain. */
  formLocation: string;
  interest: string | null;
  landingPage: string | null;
  referrerDomain: string | null;
  /** Raw answer: a string (radio, text, days band, ages) or the multi-select array. */
  styleAnswer: string | string[] | null;
  /** 'small_group' for the small-group hub's forms, 'custom_route' for the planner; null otherwise. */
  enquiryType: EnquiryType | null;
  /** Small group: the "Which departure?" answer as shown ("Not sure" allowed). */
  departure: string | null;
  /** Planner link query ("?route=cairo,luxor-2"). Shape only: the server reads it with routeSummary(), which keeps
   *  known places. Not resolved here, so the planner's tables stay out of every page that has the form. */
  route: string | null;
  /** Google Ads measurement box: true/false when it was shown (visitor came from an ad), null otherwise. */
  adsConsent: boolean | null;
}

export type LeadValidation =
  | { ok: true; lead: LeadInput }
  | { ok: false; error: string; field?: string }
  /** Honeypot tripped: accept silently, store nothing. */
  | { ok: 'spam' };

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ROUTE_RE = /^\?route=[a-z0-9,-]{1,400}(&nile=road)?(&tours=[a-z0-9,-]{1,4000})?$/;
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid'] as const;

function str(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim().replace(/\s+/g, ' ');
  return t ? t.slice(0, max) : null;
}

function longText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

function int(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number.parseInt(v, 10) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[]): T | null {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

/** Only digits, spaces, +, -, (, ) — 6 to 20 digits. */
function phone(v: unknown): string | null {
  const s = str(v, 40);
  if (!s) return null;
  if (!/^[+\d\s()-]+$/.test(s)) return null;
  const digits = s.replace(/\D/g, '');
  return digits.length >= 6 && digits.length <= 20 ? s : null;
}

/** A string (≤300) or an array of up to 10 short strings; anything else → null. */
function styleAnswerOf(v: unknown): string | string[] | null {
  if (Array.isArray(v)) {
    const xs = v.map((x) => str(x, 80)).filter((x): x is string => Boolean(x)).slice(0, 10);
    return xs.length ? xs : null;
  }
  return str(v, 300);
}

export function normalizeLead(body: unknown): LeadValidation {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  const b = body as Record<string, unknown>;

  // Honeypot: a hidden field humans never fill.
  if (typeof b.company === 'string' && b.company.trim() !== '') return { ok: 'spam' };

  const email = str(b.email, 200)?.toLowerCase() ?? null;
  if (!email || !EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email', field: 'email' };

  const whatsappRaw = str(b.whatsapp, 40);
  const whatsapp = phone(b.whatsapp);
  if (whatsappRaw && !whatsapp) return { ok: false, error: 'invalid_whatsapp', field: 'whatsapp' };

  const kind = b.kind === 'day_tour' ? 'day_tour' : 'trip';
  const source = oneOf(b.source, LEAD_SOURCES) ?? 'home_footer';

  const travelMonth = typeof b.travelMonth === 'string' && MONTH_RE.test(b.travelMonth) ? b.travelMonth : null;
  const startDate = typeof b.startDate === 'string' && DATE_RE.test(b.startDate) ? b.startDate : null;
  const endDate = typeof b.endDate === 'string' && DATE_RE.test(b.endDate) ? b.endDate : null;
  if (startDate && endDate && endDate < startDate) {
    return { ok: false, error: 'invalid_dates', field: 'endDate' };
  }
  if (kind === 'day_tour' && !startDate) return { ok: false, error: 'missing_date', field: 'startDate' };

  const adults = int(b.adults, 1, 30, 2);
  const children = int(b.children, 0, 20, 0);

  const utm: Record<string, string> = {};
  if (b.utm && typeof b.utm === 'object') {
    for (const k of UTM_KEYS) {
      const v = str((b.utm as Record<string, unknown>)[k], 200);
      if (v) utm[k] = v;
    }
  }

  const pagePath = str(b.pagePath, 300);

  return {
    ok: true,
    lead: {
      source,
      kind,
      locale: oneOf(b.locale, ['en', 'es', 'ja'] as const) ?? 'en',
      email,
      whatsapp,
      travelMonth,
      startDate,
      endDate,
      days: kind === 'trip' ? oneOf(b.days, DAY_BANDS) : null,
      adults,
      children,
      childAges: children > 0 ? str(b.childAges, 80) : null,
      budget: kind === 'trip' ? oneOf(b.budget, BUDGET_BANDS) : null,
      notes: longText(b.notes, 2000),
      tourSlug: str(b.tourSlug, 200),
      tourTitle: str(b.tourTitle, 200),
      pagePath: pagePath && pagePath.startsWith('/') ? pagePath : null,
      utm,
      estimatedTotal:
        typeof b.estimatedTotal === 'number' && Number.isFinite(b.estimatedTotal) && b.estimatedTotal > 0 && b.estimatedTotal < 100_000_000
          ? Math.round(b.estimatedTotal)
          : null,
      estimatedCurrency:
        typeof b.estimatedCurrency === 'string' && /^(EUR|USD|GBP|AUD|CAD|JPY)$/.test(b.estimatedCurrency)
          ? b.estimatedCurrency
          : null,
      coupon: normalizeCode(b.coupon),
      journey: kind === 'trip' ? oneOf(b.journey, JOURNEY_KEYS) : null,
      formLocation: source,
      interest: str(b.interest, 100),
      landingPage: (() => {
        const lp = str(b.landingPage, 300);
        return lp && lp.startsWith('/') ? lp : null;
      })(),
      referrerDomain: (() => {
        const d = str(b.referrerDomain, 100)?.toLowerCase() ?? null;
        return d && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) ? d : null;
      })(),
      styleAnswer: kind === 'trip' ? styleAnswerOf(b.styleAnswer) : null,
      enquiryType: kind === 'trip' ? oneOf(b.enquiryType, ENQUIRY_TYPES) : null,
      departure: kind === 'trip' && b.enquiryType === 'small_group' ? str(b.departure, 200) : null,
      route:
        kind === 'trip' && b.enquiryType === 'custom_route' && typeof b.route === 'string' && ROUTE_RE.test(b.route)
          ? b.route
          : null,
      // Only meaningful with a Google click code: without one the box was never shown.
      adsConsent: utm.gclid || utm.gbraid || utm.wbraid ? (typeof b.adsConsent === 'boolean' ? b.adsConsent : null) : null,
    },
  };
}

/** Test leads (2026-11-10): stored with is_test, never emailed or counted. */
export const TEST_EMAIL_DOMAIN = '@test.travel2egypt.org';
export function isTestEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.toLowerCase().endsWith(TEST_EMAIL_DOMAIN);
}

/** Short human reference for the thank-you state and the team email. */
export function leadReference(bytes: Uint8Array = crypto.getRandomValues(new Uint8Array(6))): string {
  // 32 unambiguous characters (no 0/O, 1/I): 6 chars ≈ 1 in a billion.
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (const b of Array.from(bytes.slice(0, 6))) out += alphabet[b % 32];
  return `T2E-${out}`;
}
