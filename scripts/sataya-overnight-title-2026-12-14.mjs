/**
 * Overnight Sataya: the page is labelled "Private" while its own text says a
 * shared boat (ad landing page check, 14 Dec 2026). Same model as the Sataya
 * day trip (owner rule, 13 Dec: a place on the shared boat, with a private
 * car), so the title now says so, as the sibling pages do. Titles only.
 *   node scripts/sataya-overnight-title-2026-12-14.mjs [--apply]
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPLY = process.argv.includes('--apply');
const TOKEN = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN;
const API = 'https://ufallvd2.api.sanity.io/v2024-05-23/data';
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const ID = 'wp-page-154883';
const TITLES = {
  en: ['Overnight Sataya Dolphin Reef Safari, Red Sea', 'Overnight Sataya Dolphin Reef Safari, Red Sea: Shared Boat, Private Transfers'],
  es: ['Una noche en el arrecife de los delfines de Sataya, mar Rojo', 'Una noche en el arrecife de los delfines de Sataya, mar Rojo: barco compartido, traslados privados'],
  ja: ['サタヤのイルカの礁で船中泊：紅海のリーフサファリ', 'サタヤのイルカの礁で船中泊：紅海のリーフサファリ（乗合ボート、専用車での送迎）'],
};

const url = `${API}/query/production?perspective=published&query=${encodeURIComponent(`*[_id=="${ID}"][0]`)}`;
const doc = (await (await fetch(url, { headers: H })).json()).result;
if (!doc) throw new Error('document not found');
const set = {};
for (const [lang, [from, to]] of Object.entries(TITLES)) {
  const cur = doc.title.find((t) => t._key === lang)?.value;
  if (cur === to) continue;
  if (cur !== from) throw new Error(`${lang}: title is not the expected one: ${cur}`);
  set[`title[_key=="${lang}"].value`] = to;
  console.log(`${lang}: ${from}\n  → ${to}`);
}
if (!Object.keys(set).length) { console.log('nothing to change'); process.exit(0); }
if (!APPLY) { console.log('dry run; pass --apply to write'); process.exit(0); }
const dir = process.env.ROLLBACK_DIR || 'migration/rollback';
mkdirSync(dir, { recursive: true });
const file = `${dir}/sataya-overnight-title.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify([doc], null, 1));
console.log('snapshot', file);
const res = await fetch(`${API}/mutate/production`, { method: 'POST', headers: H, body: JSON.stringify({ mutations: [{ patch: { id: ID, ifRevisionID: doc._rev, set } }] }) });
const out = await res.json();
if (!res.ok) throw new Error(JSON.stringify(out).slice(0, 600));
console.log('applied, transaction', out.transactionId);
