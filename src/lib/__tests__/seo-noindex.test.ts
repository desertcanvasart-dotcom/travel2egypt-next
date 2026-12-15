/**
 * The "noIndex" tick in Studio must reach the page. The tour query had two
 * `seo` blocks and the second one, without the flag, won: a tour held back
 * from Google stayed indexable (found 15 Dec 2026).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tourBySlugQuery } from '../../sanity/lib/queries';

const source = readFileSync(new URL('../../sanity/lib/queries.ts', import.meta.url), 'utf8');
const blocks = [...source.matchAll(/seo\{\s*\n[\s\S]*?ogImage[\s\S]*?\n\s*\}/g)].map((m) => m[0]);
assert.ok(blocks.length >= 8, 'seo blocks not found');
for (const b of blocks) assert.match(b, /\bnoIndex\b/, `seo block without noIndex:\n${b}`);

const tour = tourBySlugQuery('en');
assert.equal((tour.match(/(^|\s)"?seo"?\s*[:{]/g) ?? []).length, 1, 'tour query must have exactly one seo block');
console.log(`seo-noindex: ${blocks.length} page queries carry the flag`);
