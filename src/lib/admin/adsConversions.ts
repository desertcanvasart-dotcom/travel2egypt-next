import { realLeads, type LeadRow } from './reportAgg';

/**
 * Google Ads offline conversions (owner, 14 Dec 2026: "upload from records").
 * Enquiries that arrived from a Google Ads click carry the click ID (`gclid`)
 * in `utm`; this turns them into the CSV that Google Ads Data Manager imports.
 * No personal data: click ID, conversion name, time and our enquiry reference
 * (used by Google to drop duplicates) only. Only enquiries whose visitor ticked
 * the form's consent box (`ads_consent`, 2026-12-14) are included.
 */
export type AdsLeadRow = LeadRow & { reference?: string | null; ads_consent?: boolean | null };

export const ADS_HEADER = ['Google Click ID', 'Conversion Name', 'Conversion Time', 'Order ID'] as const;
/** Google imports conversions up to 90 days after the click. */
export const ADS_WINDOW_DAYS = 90;

const GCLID = /^[A-Za-z0-9_-]{10,200}$/;

/** "2026-12-13T09:58:35.030908+00:00" → "2026-12-13T09:58:35+00:00" (UTC, with the offset Google asks for). */
export function adsTime(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toISOString().slice(0, 19)}+00:00`;
}

export function adsRows(leads: AdsLeadRow[], conversionName: string, now = new Date()): string[][] {
  const since = now.getTime() - ADS_WINDOW_DAYS * 86_400_000;
  const seen = new Set<string>();
  const rows: string[][] = [];
  for (const l of realLeads(leads)) {
    if (l.ads_consent !== true) continue;
    const gclid = l.utm?.gclid?.trim();
    if (!gclid || !GCLID.test(gclid)) continue;
    const t = new Date(l.created_at).getTime();
    if (Number.isNaN(t) || t < since || t > now.getTime()) continue;
    const time = adsTime(l.created_at);
    if (!time) continue;
    // One enquiry per click: a visitor who sends the form twice is one conversion.
    if (seen.has(gclid)) continue;
    seen.add(gclid);
    rows.push([gclid, conversionName, time, l.reference ?? '']);
  }
  return rows.sort((a, b) => a[2].localeCompare(b[2]));
}

const cell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function adsCsv(leads: AdsLeadRow[], conversionName: string, now = new Date()): string {
  const lines = [ADS_HEADER as readonly string[], ...adsRows(leads, conversionName, now)];
  return lines.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
