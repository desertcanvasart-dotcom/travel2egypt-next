/**
 * The four duration pages list trips of the exact length first (audit, 14 Dec
 * 2026: the 7-day page opened with an 8-day trip, the 14-day page with a
 * 12-day one). Only the order of relatedTours changes: exact length first,
 * then by distance from it; the existing order is kept within each group.
 * Production dataset; snapshots first.
 *   node scripts/duration-landing-order-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const TOKEN = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN;
const API = 'https://ufallvd2.api.sanity.io/v2024-05-23/data';
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const q = async (groq) => {
  const url = `${API}/query/production?perspective=published&query=${encodeURIComponent(groq)}`;
  const j = await (await fetch(url, { headers: H })).json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
};

const PAGES = {
  'tourLanding.4-days-egypt-tours': 4,
  'tourLanding.7-days-egypt-tours': 7,
  'tourLanding.10-days-egypt-tours': 10,
  'tourLanding.14-days-egypt-tours': 14,
};

const mutations = [];
const snapshots = [];
for (const [id, days] of Object.entries(PAGES)) {
  const doc = await q(`*[_id=="${id}"][0]`);
  const info = await q(`*[_id=="${id}"][0].relatedTours[]{_key,"d":@->durationDays,"s":@->slug[_key=="en"][0].value.current}`);
  const dist = Object.fromEntries(info.map((r) => [r._key, Math.abs((r.d ?? 99) - days)]));
  const sorted = doc.relatedTours
    .map((r, i) => ({ r, i }))
    .sort((a, b) => dist[a.r._key] - dist[b.r._key] || a.i - b.i)
    .map((x) => x.r);
  const label = (list) => list.map((r) => info.find((x) => x._key === r._key).d).join(' ');
  console.log(`${id}\n   was: ${label(doc.relatedTours)}\n   now: ${label(sorted)}`);
  if (JSON.stringify(sorted) === JSON.stringify(doc.relatedTours)) continue;
  snapshots.push(doc);
  mutations.push({ patch: { id, ifRevisionID: doc._rev, set: { relatedTours: sorted } } });
}

if (!APPLY) {
  console.log(`dry run, ${mutations.length} mutations; pass --apply to write`);
  process.exit(0);
}
if (!mutations.length) process.exit(0);
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/duration-landing-order.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(snapshots, null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied', out.results.length, 'transaction', out.transactionId);
