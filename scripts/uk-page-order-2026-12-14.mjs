/**
 * UK country page: "The Pearl of the Red Sea" (sea first, then Cairo) moves
 * from the top of the list to the end, since the page recommends the sites
 * first and the sea last (owner, 14 Dec 2026). Order only; snapshot first.
 *   node scripts/uk-page-order-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const TOKEN = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN;
const API = 'https://ufallvd2.api.sanity.io/v2024-05-23/data';
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const ID = 'tourLanding.egypt-tours-from-uk';
const MOVE = 'tour.the-pearl-of-red-sea-hurghada';

const url = `${API}/query/production?perspective=published&query=${encodeURIComponent(`*[_id=="${ID}"][0]`)}`;
const doc = (await (await fetch(url, { headers: H })).json()).result;
if (!doc) throw new Error('UK page not found');
const list = doc.relatedTours ?? [];
const i = list.findIndex((r) => r._ref === MOVE);
if (i < 0) throw new Error(`${MOVE} is not on the page`);
if (i === list.length - 1) { console.log('already last'); process.exit(0); }
const next = [...list.slice(0, i), ...list.slice(i + 1), list[i]];
console.log(`${MOVE}: position ${i + 1} → ${next.length} of ${next.length}`);
if (!APPLY) { console.log('dry run; pass --apply to write'); process.exit(0); }
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/uk-page-order.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify([doc], null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations: [{ patch: { id: ID, ifRevisionID: doc._rev, set: { relatedTours: next } } }] }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied, transaction', out.transactionId);
