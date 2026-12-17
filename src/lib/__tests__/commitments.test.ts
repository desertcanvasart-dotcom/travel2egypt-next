import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONCIERGE_SYSTEM_PROMPT } from '@/lib/conciergePrompt';
import { COMMITMENTS, COMMITMENT_GUIDE, commitmentsFor, tourPromiseKeys, type Commitment } from '../../data/commitments';
import { COMMITMENTS_BLOCK } from '../../sanity/schemas/_archiveBlocks';
// @ts-ignore plain .mjs without types
import { numericGate } from '../../../scripts/content-lint/numeric-gate.mjs';

const locked = readFileSync(new URL('../../../docs/pain-point-promises-copy-2026-12-15.md', import.meta.url), 'utf8');
assert.match(locked, /^\*\*Status: LOCKED/m);

// Every promise is in Part 2 of the locked file, word for word, and Part 2 has no promise we miss.
const part2 = locked.split('## Part 2.')[1];
const entries = Object.values(COMMITMENTS) as Commitment[];
for (const c of entries) for (const t of Object.values(c.text)) assert.ok(part2.includes(`- **New:** ${t}\n`), t);
assert.equal(part2.match(/^- \*\*New:\*\* /gm)?.length, entries.length * 3);

// Figures agree across languages.
const by = (l: 'en' | 'es' | 'ja') => Object.fromEntries(Object.entries(COMMITMENTS).map(([k, c]) => [k, c.text[l]]));
numericGate(by('en'), by('es'), 'es', { quiet: true });
numericGate(by('en'), by('ja'), 'ja', { quiet: true });

// Order is kept; unknown, repeated and inherited names are dropped; bad input is safe.
assert.deepEqual(commitmentsFor(['shopping_stops', 'price_promise', 'nope', 'price_promise', 'toString'], 'es').map((c) => c.key), ['shopping_stops', 'price_promise']);
assert.deepEqual(commitmentsFor(undefined, 'en'), []);

// An unconfirmed promise never renders.
const text = { en: 'x', es: 'x', ja: 'x' };
assert.deepEqual(commitmentsFor(['a', 'b'], 'en', { a: { status: 'needs_confirmation', text }, b: { status: 'confirmed', text } }).map((c) => c.key), ['b']);

// Studio offers exactly the promises that exist.
const offered = (COMMITMENTS_BLOCK.fields[0] as unknown as { options: { list: Array<{ value: string }> } }).options.list.map((o) => o.value);
assert.deepEqual(offered.sort(), Object.keys(COMMITMENTS).sort());

// The manager's contact details go to booked guests only (owner, 15 Dec): no phone number here.
assert.doesNotMatch(JSON.stringify(COMMITMENTS), /\+?\d[\d ]{7,}/);
// The AI concierge quotes the same promises (EN and ES, the languages it speaks).
for (const [key, { text }] of Object.entries(COMMITMENTS))
  for (const locale of ['en', 'es'] as const)
    assert.ok(CONCIERGE_SYSTEM_PROMPT.includes(`"${text[locale]}"`), `concierge prompt: ${key} ${locale} differs`);

// Tour pages: the promises that apply to each kind of trip.
assert.deepEqual(tourPromiseKeys({ bookedOnSawa: false, guidedSightseeing: true }), ['price_promise', 'shopping_stops', 'escalation_contact']);
assert.deepEqual(tourPromiseKeys({ bookedOnSawa: false, guidedSightseeing: false }), ['price_promise', 'escalation_contact']);
assert.deepEqual(tourPromiseKeys({ bookedOnSawa: true, guidedSightseeing: true, overnights: ['Nile cruise ship'] }), []);
for (const ship of ['Nile cruise ship, Luxor', 'Crucero por el Nilo', 'ナイル川クルーズ船', 'Your dahabiya, at Esna'])
  assert.ok(tourPromiseKeys({ bookedOnSawa: false, guidedSightseeing: true, overnights: [null, ship] }).includes('cruise_vessel_substitution'), ship);
assert.ok(!tourPromiseKeys({ bookedOnSawa: false, guidedSightseeing: true, overnights: ['Cairo hotel', 'On the felucca, near Kom Ombo'] }).includes('cruise_vessel_substitution'));
assert.deepEqual(Object.keys(COMMITMENT_GUIDE).sort(), Object.keys(COMMITMENTS).sort());

console.log('commitments: ok');
