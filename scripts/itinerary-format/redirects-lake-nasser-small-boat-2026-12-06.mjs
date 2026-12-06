/**
 * Redirect map for Lake Nasser by Small Boat (owner, 6 Dec 2026). Hand edit of migration/redirect-map.generated.ts
 * (never redirect-map:regenerate): every old URL of the retired/renamed pages, EN/ES/JA, 301s straight to its new
 * page, and every older row that landed on one of them is repointed (no chains).
 *   node scripts/itinerary-format/redirects-lake-nasser-small-boat-2026-12-06.mjs [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { OLD_PATHS } from './retire-lake-nasser-small-boat-2026-12-06.paths.mjs';

const F = 'migration/redirect-map.generated.ts';
const src = readFileSync(F, 'utf8');
const start = src.indexOf('export const redirects: RedirectRule[] = ') + 'export const redirects: RedirectRule[] = '.length;
const end = src.lastIndexOf('];') + 1;
const rows = JSON.parse(src.slice(start, end));
let repointed = 0, updated = 0;
for (const r of rows) if (OLD_PATHS[r.destination]) { r.destination = OLD_PATHS[r.destination]; repointed++; }
const bySource = new Map(rows.map((r) => [r.source, r]));
const added = [];
for (const [from, to] of Object.entries(OLD_PATHS)) {
  const r = bySource.get(from);
  if (r) { if (r.destination !== to) { r.destination = to; updated++; } }
  else added.push({ source: from, destination: to, permanent: true });
}
const all = [...added, ...rows];
const news = new Set(Object.values(OLD_PATHS));
const bad = all.filter((r) => news.has(r.source));
if (bad.length) throw new Error(`a new page is a redirect source: ${bad.map((r) => r.source).join(', ')}`);
const srcs = new Set(all.map((r) => r.source));
const chains = all.filter((r) => srcs.has(r.destination));
console.log(`rows ${rows.length} → ${all.length}: added ${added.length}, updated ${updated}, repointed ${repointed}; chains overall ${chains.length}`);
for (const a of added) console.log(`  + ${a.source} → ${a.destination}`);
if (process.argv.includes('--apply')) {
  writeFileSync(F, src.slice(0, start) + JSON.stringify(all, null, 2) + src.slice(end));
  console.log('WRITTEN', F);
}
