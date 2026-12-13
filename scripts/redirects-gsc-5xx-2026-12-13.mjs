/**
 * Redirects for the Search Console "Server error (5xx)" list read on 13 Dec 2026 (142 URLs).
 * 122 already reach a live page; these 16 old WordPress URLs returned 404 (two of them 500) and
 * now 301 straight to their live page. Hand edit of migration/redirect-map.generated.ts
 * (never redirect-map:regenerate). Four URLs with no clear live match stay 404.
 *   node scripts/redirects-gsc-5xx-2026-12-13.mjs [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';

const NEW = {
  '/ja/なぜ私たちを選ぶのか？': '/ja/about',
  '/the-four-seasons-hotel-san-stephano': '/hotels/the-four-seasons-hotel-san-stephano',
  '/ja/カイロ少人数日帰りツアー': '/ja/kairo-sho-ninzu-higaeri-tsua',
  '/es/ofertas-exclusivas': '/es/paquetes-de-viaje-a-egipto',
  '/exclusive-deals': '/egypt-travel-packages',
  '/dahab-historical-guide-5': '/guide/dahab/dahab-historical-guide',
  '/ticket-prices-for-attractions-in-cairo': '/guide/cairo/ticket-prices-for-attractions-in-cairo',
  '/es/sharm-el-sheij-excursiones-privadas-de-un-dia': '/es/sharm-el-sheikh-excursiones-privadas-de-un-dia',
  '/es/semiramis-intercontinental': '/es/hotels/intercontinental-cairo-semiramis',
  '/menya-day-tour': '/minya-day-tour',
  '/es/como-viajar-a-al-gouna': '/es/guide/el-gouna/como-viajar-a-al-gouna',
  '/es/clima-en-abu-simbel': '/es/guide/abu-simbel/clima-y-mejor-epoca-para-visitar-abu-simbel',
  '/dahshur-from-alexandria': '/private-day-trip-to-memphis-saqqara-and-dahshur-from-alexandria',
  '/ja/ハーン・アル・ハリリ-バザール': '/ja/wiki/monuments/ハーン・アル・ハリリ-バザール',
  '/ja/ムハンマド・アリー・パシャのサビール': '/ja/wiki/monuments/ムハンマド・アリー・パシャのサビール',
  '/ja/ツアーリストのトップ検索': '/ja/ejiputo-ryoko-pakkeeji',
};

const F = 'migration/redirect-map.generated.ts';
const src = readFileSync(F, 'utf8');
const KEY = 'export const redirects: RedirectRule[] = ';
const start = src.indexOf(KEY) + KEY.length;
const end = src.lastIndexOf('];') + 1;
const rows = JSON.parse(src.slice(start, end));
const srcs = new Set(rows.map((r) => r.source));
const added = [];
for (const [from, to] of Object.entries(NEW)) {
  if (srcs.has(from)) throw new Error(`already a source: ${from}`);
  if (srcs.has(to)) throw new Error(`target is itself a redirect source (chain): ${to}`);
  added.push({ source: from, destination: to, permanent: true });
}
const dests = new Set(rows.map((r) => r.destination));
const hijack = added.filter((a) => dests.has(a.source));
if (hijack.length) throw new Error(`an existing row lands on a new source: ${hijack.map((a) => a.source).join(', ')}`);
const all = [...added, ...rows];
console.log(`rows ${rows.length} → ${all.length}: added ${added.length}`);
for (const a of added) console.log(`  + ${a.source} → ${a.destination}`);
if (process.argv.includes('--apply')) {
  writeFileSync(F, src.slice(0, start) + JSON.stringify(all, null, 2) + src.slice(end));
  console.log('WRITTEN', F);
}
