/**
 * A `hidden` tour was merged into another one: its address redirects. A list
 * that still offers it shows one trip and opens a different one. Every query
 * that lists tours must leave hidden ones out (audit leftovers, 15 Dec 2026).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as queries from '../../sanity/lib/queries';

const lists: Record<string, string> = {
  allDayTours: queries.allDayToursQuery('en'),
  privateDayTours: queries.privateDayToursQuery('en'),
  groupDayTours: queries.groupDayToursQuery('en'),
  dayToursByMode: queries.dayToursByModeQuery('en'),
  siblingDayTours: queries.siblingDayToursQuery('en'),
  articleRelatedWeave: queries.articleRelatedWeaveQuery,
  navPrices: readFileSync(new URL('../nav/navData.ts', import.meta.url), 'utf8'),
};

/** The filter of each `*[_type == "tour" …]`, up to its closing bracket. */
function tourFilters(source: string): string[] {
  const out: string[] = [];
  for (const m of source.matchAll(/\*\[\s*_type == "tour"/g)) {
    let depth = 0;
    let i = m.index! + 1;
    const from = i;
    do {
      if (source[i] === '[') depth++;
      if (source[i] === ']') depth--;
      i++;
    } while (depth > 0 && i < source.length);
    out.push(source.slice(from, i));
  }
  return out;
}

for (const [name, source] of Object.entries(lists)) {
  const filters = tourFilters(source);
  assert.ok(filters.length > 0, `${name}: no tour filter found`);
  for (const f of filters) assert.match(f, /hidden != true/, `${name} can list a retired tour: ${f}`);
}
console.log(`retired-tours-hidden: ${Object.keys(lists).length} queries leave retired tours out`);
