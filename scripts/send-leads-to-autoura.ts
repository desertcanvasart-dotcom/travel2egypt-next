/**
 * One-off: send the form leads that were only emailed (before 2026-11-12) to
 * the Autoura app, so they land in the team's CRM too.
 *
 *   npx tsx scripts/send-leads-to-autoura.ts          # dry run: lists them
 *   npx tsx scripts/send-leads-to-autoura.ts --send   # sends them
 *
 * Picks every non-test lead not yet in Autoura: no outcome yet, or 'failed'
 * (needs migration 0013). Safe to re-run: Autoura files a reference
 * once, so a lead sent twice answers duplicate_ignored. Reads .env
 * (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, AUTOURA_WEBHOOK_URL,
 * AUTOURA_WEBHOOK_SECRET) — point them at production to backfill production.
 */
import { config as loadEnv } from 'dotenv';

// override: the .env file wins over the shell — a shell that already has
// SUPABASE_URL (even empty) would otherwise keep it and the script reads nothing.
loadEnv({ override: true });

import { DEFAULT_BRAND } from '../src/lib/concierge/brands';
import { JOURNEYS } from '../src/lib/journeys/registry';
import { sendLeadToAutoura, toAutouraLead, leadWebhookUrl } from '../src/lib/leads/autoura';
import { BUDGET_LABELS, type LeadInput } from '../src/lib/leads/schema';
import { PLACES } from '../src/lib/planner/places';
import { toQuery, type Stop } from '../src/lib/planner/route';
import { routeSummary } from '../src/lib/planner/summary';
import { conciergeDb } from '../src/lib/supabase/server';

const SITE = 'https://travel2egypt.org';
const send = process.argv.includes('--send');

type Row = Record<string, unknown>;

/** The planner route kept in leads.route (migration 0014), read back through the planner. */
function storedRoute(r: Row) {
  const route = r.route as { stops?: Stop[]; cruise?: boolean } | null | undefined;
  const stops = (route?.stops ?? []).filter((s) => s.id in PLACES);
  const summary = routeSummary(toQuery({ stops, cruise: route?.cruise !== false }));
  return summary ? { text: summary.text, tours: summary.tours, url: `${SITE}${summary.path}` } : null;
}

/** A stored lead row → the shape toAutouraLead reads. */
function asLead(r: Row): LeadInput {
  const s = (k: string) => (typeof r[k] === 'string' && (r[k] as string).trim() ? (r[k] as string) : null);
  return {
    source: (r.source as LeadInput['source']) ?? 'home_hero',
    kind: (r.kind as LeadInput['kind']) ?? 'trip',
    locale: s('locale') ?? 'en',
    email: s('email') ?? '',
    whatsapp: s('whatsapp'),
    travelMonth: s('travel_month'),
    startDate: s('start_date'),
    endDate: s('end_date'),
    days: (r.days_band as LeadInput['days']) ?? null,
    adults: Number(r.adults ?? 0),
    children: Number(r.children ?? 0),
    childAges: s('child_ages'),
    budget: (r.budget_band as LeadInput['budget']) ?? null,
    notes: s('notes'),
    tourSlug: s('tour_slug'),
    tourTitle: s('tour_title'),
    pagePath: s('page_path'),
    utm: (r.utm as Record<string, string>) ?? {},
    estimatedTotal: null,
    estimatedCurrency: null,
    coupon: null,
    journey: (r.journey as LeadInput['journey']) ?? null,
    formLocation: s('form_location') ?? '',
    interest: s('interest'),
    landingPage: s('landing_page'),
    referrerDomain: s('referrer_domain'),
    styleAnswer: (r.style_answer as LeadInput['styleAnswer']) ?? null,
    enquiryType: (r.enquiry_type as LeadInput['enquiryType']) ?? null,
    departure: null,
    route: null,
    adsConsent: null,
  };
}

async function main() {
  console.log('Autoura lead webhook:', leadWebhookUrl(process.env) ?? '(not set)');
  const db = conciergeDb();
  const { data, error } = await db
    .from('leads')
    .select('*')
    // Never tried, or tried and refused/unreachable (e.g. sent before the
    // Autoura side was live). 'sent' is never resent.
    .or('autoura_status.is.null,autoura_status.eq.failed')
    .order('created_at', { ascending: true });
  if (error) throw new Error(`reading leads: ${error.message} (is migration 0013 applied?)`);
  // Test leads are never sent (filtered here: one .or() per query).
  const rows = ((data ?? []) as Row[]).filter(r => r.is_test !== true);
  console.log(`${rows.length} lead(s) not yet in Autoura (never sent, or failed)${send ? '' : ' — dry run, pass --send to send'}`);
  for (const r of rows) {
    const lead = asLead(r);
    const line = `${String(r.created_at).slice(0, 16)}  ${r.reference}  ${lead.email}`;
    if (!send) { console.log(line); continue; }
    const payload = toAutouraLead(String(r.reference), lead, {
      brand: DEFAULT_BRAND,
      site: SITE,
      budgetLabel: lead.budget ? BUDGET_LABELS[lead.budget] : null,
      journeyLabel: lead.journey && JOURNEYS[lead.journey] ? `${JOURNEYS[lead.journey].label.en} (${lead.journey})` : null,
      route: storedRoute(r),
    });
    const result = await sendLeadToAutoura(payload);
    const status = (result.response as { data?: { status?: string } } | null)?.data?.status ?? '';
    console.log(`${line}  → ${result.status} ${result.httpStatus ?? ''} ${status}`);
    await db.from('leads')
      .update({ autoura_status: result.status, autoura_response: result.response as never, autoura_attempts: result.attempts } as never)
      .eq('id', r.id as string);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
