import assert from 'node:assert/strict';
import { couponAnswer, couponLine, inPeak, normalizeCode } from '../sales/coupon-rules';
import { bestSale, coversDate, daysLeft, fairWasPrice, isLive, saleLine, saleOff, type SiteSale } from '../sales/rules';

// Tour sales on the website (stage 2, 9 Dec 2026).

const sale = (o: Partial<SiteSale> = {}): SiteSale => ({
  id: 's1', name: 'Winter sale', kind: 'percent', value: 15,
  startsOn: '2027-01-10', endsOn: '2027-01-31',
  startsAt: '2027-01-09T22:00:00.000Z', endsAt: '2027-01-31T22:00:00.000Z',
  travelFrom: null, travelTo: null, minPrice: null, ...o,
});

// On from the first moment of its first day until the end of its last day, in Cairo time.
assert.equal(isLive(sale(), new Date('2027-01-09T21:59:00Z')), false);
assert.equal(isLive(sale(), new Date('2027-01-09T22:00:00Z')), true);
assert.equal(isLive(sale(), new Date('2027-01-31T21:59:00Z')), true);
assert.equal(isLive(sale(), new Date('2027-01-31T22:00:00Z')), false, 'the sale price ends with the sale');

// Percent and fixed amounts; a fixed amount never below its lowest price (never below cost).
assert.equal(saleOff(200, sale()), 170);
assert.equal(saleOff(99.99, sale({ value: 10 })), 89.99);
const fixed = sale({ kind: 'fixed', value: 30, minPrice: 130 });
assert.equal(saleOff(200, fixed), 170);
assert.equal(saleOff(130, fixed), 100);
assert.equal(saleOff(129, fixed), null, 'below the lowest price the amount may come off');
assert.equal(saleOff(200, sale({ kind: 'fixed', minPrice: null })), null);

// Two sales never add up: the better one for the visitor; the same, the longer one.
const a = sale({ id: 'a', value: 10 });
const b = sale({ id: 'b', kind: 'fixed', value: 30, minPrice: 130 });
assert.equal(bestSale(200, [a, b])?.sale.id, 'b');
assert.equal(bestSale(400, [a, b])?.sale.id, 'a');
assert.equal(bestSale(100, [b]), null);
const longer = sale({ id: 'c', value: 10, endsAt: '2027-02-28T22:00:00.000Z' });
assert.equal(bestSale(200, [a, longer])?.sale.id, 'c');

// The travel window: no date yet counts; a date outside does not.
const window = sale({ travelFrom: '2027-02-01', travelTo: '2027-03-31' });
assert.equal(coversDate(window, null), true);
assert.equal(coversDate(window, '2027-02-01'), true);
assert.equal(coversDate(window, '2027-04-01'), false);
assert.equal(coversDate(sale({ travelTo: '2027-03-31' }), '2027-01-15'), true);

// The 30-day rule (owner, "go fair").
const P = (n: number) => [n + 40, n + 20, n + 20, n + 10, n + 10, n + 10, n + 10, n];
// Recorded long enough at today's price: fine.
assert.deepEqual(fairWasPrice([{ since: '2026-12-01', perAdult: P(100) }], P(100), '2027-01-10'), { ok: true });
// Not recorded 30 days before the sale: no sale yet, and from when.
assert.deepEqual(fairWasPrice([{ since: '2026-12-20', perAdult: P(100) }], P(100), '2027-01-10'), { ok: false, reason: 'no_history', from: '2027-01-19' });
assert.deepEqual(fairWasPrice([], P(100), '2027-01-10'), { ok: false, reason: 'no_history', from: null });
// Raised in the 30 days: no sale until 30 days after the raise.
assert.deepEqual(
  fairWasPrice([{ since: '2026-11-01', perAdult: P(90) }, { since: '2026-12-20', perAdult: P(100) }], P(100), '2027-01-10'),
  { ok: false, reason: 'raised', from: '2027-01-19' },
);
// Raised for one group size only: still a raise.
const oneUp = P(100).map((p, i) => (i === 0 ? p + 5 : p));
assert.equal(fairWasPrice([{ since: '2026-11-01', perAdult: P(100) }, { since: '2026-12-20', perAdult: oneUp }], oneUp, '2027-01-10').ok, false);
// Raised before the 30 days: fine.
assert.deepEqual(fairWasPrice([{ since: '2026-10-01', perAdult: P(90) }, { since: '2026-12-01', perAdult: P(100) }], P(100), '2027-01-10'), { ok: true });
// Lowered in the 30 days: today's price is the lowest, so it is the "was" price.
assert.deepEqual(fairWasPrice([{ since: '2026-11-01', perAdult: P(120) }, { since: '2026-12-20', perAdult: P(100) }], P(100), '2027-01-10'), { ok: true });
// Lowered, then raised back: no.
assert.equal(
  fairWasPrice([{ since: '2026-11-01', perAdult: P(120) }, { since: '2026-12-15', perAdult: P(90) }, { since: '2026-12-25', perAdult: P(120) }], P(120), '2027-01-10').ok,
  false,
);
// Today's price differs from the last recorded one (changed since the last record): no.
assert.deepEqual(fairWasPrice([{ since: '2026-11-01', perAdult: P(100) }], P(110), '2027-01-10'), { ok: false, reason: 'raised', from: null });
assert.equal(fairWasPrice([{ since: '2026-11-01', perAdult: P(100) }], P(95), '2027-01-10').ok, false, 'a lowering not yet recorded waits for the record');
// A size with no price is left out of the comparison.
const shared = [null, 200, null, 180, null, 170, null, 160];
assert.deepEqual(fairWasPrice([{ since: '2026-11-01', perAdult: shared }], shared, '2027-01-10'), { ok: true });

// The countdown.
assert.equal(daysLeft(sale(), new Date('2027-01-31T10:00:00Z')), 1);
assert.equal(daysLeft(sale(), new Date('2027-01-25T10:00:00Z')), 7);
assert.equal(daysLeft(sale(), new Date('2027-02-01T10:00:00Z')), 0);

// What the team reads.
assert.equal(saleLine(sale(), { startDate: null, travelMonth: null }), 'Winter sale: 15% off, book by 31 January 2027; not on peak-season dates');
assert.equal(
  saleLine(sale({ kind: 'fixed', value: 30, minPrice: 130, travelFrom: '2027-02-01', travelTo: '2027-03-31' }), { startDate: '2027-04-10', travelMonth: null }),
  "Winter sale: EUR 30 off each adult, book by 31 January 2027; for trips from 1 February 2027 up to 31 March 2027; the date asked for is outside the sale's travel dates; not on peak-season dates",
);
assert.ok(!saleLine(window, { startDate: null, travelMonth: '2027-03' }).includes('outside'));
assert.ok(!saleLine(sale({ travelFrom: '2027-02-15', travelTo: '2027-03-31' }), { startDate: null, travelMonth: '2027-02' }).includes('outside'), 'a month reaching into the window');
assert.ok(saleLine(window, { startDate: null, travelMonth: '2026-12' }).includes('outside'));

// Coupon codes (stage 4): the code as Autoura keeps it.
assert.deepEqual([' news10 ', 'win ter-2', 'ab', 'x!y', '', null].map(normalizeCode), ['NEWS10', 'WINTER-2', null, null, null, null]);

// Peak seasons: both ends count; no date, no peak.
const peaks = [{ ranges: [{ start: '2027-12-20', end: '2028-01-05' }] }];
assert.deepEqual(['2027-12-19', '2027-12-20', '2028-01-05', '2028-01-06', null].map((d) => inPeak(peaks, d)), [false, true, true, false, false]);

// Autoura's answer, with the peak rule on top.
const works = { valid: true, code: 'NEWS10', name: 'News offer', kind: 'percent', value: 10, currency: null, endsOn: '2027-01-31', travelFrom: '2027-02-01', travelTo: null, minPrice: null };
assert.deepEqual(couponAnswer(works, false), {
  valid: true, code: 'NEWS10', name: 'News offer', kind: 'percent', value: 10, currency: null, endsOn: '2027-01-31', travelFrom: '2027-02-01', travelTo: null,
});
assert.deepEqual(couponAnswer(works, true), { valid: false, reason: 'peak' }, 'never on a peak-season date');
assert.deepEqual(couponAnswer({ valid: false, reason: 'used_up' }, false), { valid: false, reason: 'used_up' });
assert.deepEqual(couponAnswer({ valid: false, reason: 'something new' }, false), { valid: false, reason: 'unknown' });
assert.deepEqual(couponAnswer({ ...works, kind: 'fixed', currency: undefined }, false), { valid: false, reason: 'unavailable' }, 'an amount needs its currency');
assert.deepEqual(couponAnswer({ error: 'Unknown feed key' }, false), { valid: false, reason: 'unavailable' });
assert.equal((couponAnswer({ ...works, kind: 'fixed', value: 20, currency: 'EUR' }, false) as { currency: string }).currency, 'EUR');

// The team's line.
assert.equal(couponLine('NEWS10', couponAnswer(works, false)), 'NEWS10: News offer, 10% off. Not on peak-season dates.');
assert.equal(couponLine('NEWS10', couponAnswer({ ...works, kind: 'fixed', value: 20, currency: 'EUR' }, false)), 'NEWS10: News offer, EUR 20 off per person. Not on peak-season dates.');
assert.equal(couponLine('OLD', { valid: false, reason: 'used_up' }), 'OLD (does not work: used up)');

console.log('sales: all checks passed');
