import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withStandardFaq, dayTourAnswer } from '../standardFaq';

const text = (items: ReturnType<typeof withStandardFaq>) =>
  (items.find((i) => (i._key ?? '').startsWith('std-faq-included'))?.answer as Array<{ children: Array<{ text: string }> }>)?.[0]?.children.map((c) => c.text).join('');
const locked = readFileSync(new URL('../../../docs/pain-point-faq-included-copy-2026-12-15.md', import.meta.url), 'utf8');
assert.match(locked, /^\*\*Status: LOCKED/m);

// Every day-tour answer is in the locked file, byte for byte.
for (const docId of ['wp-page-87756', 'wp-page-88397', 'wp-page-87438', 'tour.hurghada-airport-transfer']) {
  for (const l of ['en', 'es', 'ja']) {
    const t = text(withStandardFaq([], l, { kind: 'dayTour', docId }));
    assert.ok(t && locked.includes(`- **New:** ${t}\n`), `${docId} ${l} not in locked file`);
  }
}
assert.equal(dayTourAnswer({ kind: 'dayTour', docId: 'wp-page-87756' }), 'A'); // Memphis, Saqqara & Dahshur
assert.equal(dayTourAnswer({ kind: 'dayTour', docId: 'tour.memphis-saqqara-and-dahshur-group-day-tour' }), 'A'); // group: same rule
assert.equal(dayTourAnswer({ kind: 'dayTour', docId: 'drafts.wp-page-88397' }), 'H'); // Karnak half-day, draft id
assert.equal(dayTourAnswer({ kind: 'dayTour', docId: 'wp-page-87764' }), 'C'); // Cairo car & guide
assert.equal(dayTourAnswer({ kind: 'dayTour', docId: 'tour.private-tour-transfer-from-luxor-to-aswan-by-bus' }), 'B');
assert.equal(dayTourAnswer({ kind: 'dayTour', docId: 'some-new-tour' }), 'B');
assert.equal(dayTourAnswer({ kind: 'dayTourHub' }), 'B'); // owner, 15 Dec
assert.equal(dayTourAnswer({ kind: 'package' }), null);

// Packages keep the November answer.
assert.match(text(withStandardFaq([], 'en')) ?? '', /Meals are included where the tour description says so\.$/);
assert.match(text(withStandardFaq(null, 'en', { kind: 'dayTour', docId: 'wp-page-87756' })) ?? '', /lunch, and mineral water throughout the day/);
assert.match(text(withStandardFaq(null, 'ja', { kind: 'dayTour', docId: 'wp-page-88397' })) ?? '', /半日ツアーには昼食は含まれません/);

// A page's own "What's included" question still replaces the standard one.
const own = [{ _key: 'x', question: 'What’s included in the tour?', answer: [] }];
assert.equal(withStandardFaq(own as never, 'en', { kind: 'dayTour', docId: 'wp-page-87756' }).filter((i) => /included/i.test(i.question ?? '')).length, 1);
// Order and cancellation answers are untouched.
assert.equal(withStandardFaq([], 'es', { kind: 'dayTour', docId: 'wp-page-87756' }).length, 3);
console.log('standard-faq: ok');
