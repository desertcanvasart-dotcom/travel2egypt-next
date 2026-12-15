import assert from 'node:assert/strict';
import { bandFor, fromPrice, priceRows, quote, seasonFor, sharedRoomsOnly, usableBands, type Band, type Season } from '../pricing/travellers';

const bands: Band[] = [
  { minPax: 1, maxPax: 1, perPerson: 120 },
  { minPax: 2, maxPax: 3, perPerson: 80 },
  { minPax: 4, maxPax: 7, perPerson: 60 },
  { minPax: 8, maxPax: 10, perPerson: 50 },
];

// Band by adult count.
assert.equal(bandFor(bands, 1)?.perPerson, 120);
assert.equal(bandFor(bands, 3)?.perPerson, 80);
assert.equal(bandFor(bands, 8)?.perPerson, 50);
assert.equal(bandFor(bands, 9), null, '9+ is "ask us" even when a band covers it');
assert.equal(bandFor(bands, 0), null);

// From = lowest band a 1–8 group can book.
assert.equal(fromPrice(bands), 50);
assert.equal(fromPrice([{ minPax: 1, maxPax: 8, perPerson: 70 }, { minPax: 9, maxPax: 12, perPerson: 40 }]), 70);
assert.equal(fromPrice([]), null);

// Children don't count toward the group: 2 adults + 2 children = the 2-adult band.
let q = quote({ bands, adults: 2, children: 2, infants: 1 });
assert.equal(q.adultPerPerson, 80);
assert.equal(q.childPerPerson, 40);
assert.equal(q.total, 2 * 80 + 2 * 40);
assert.equal(q.overMax, false);

// Peak uplift, rounded to the cent; child = 50% of the uplifted adult rate.
q = quote({ bands: [{ minPax: 1, maxPax: 8, perPerson: 33.33 }], adults: 3, children: 1, upliftPercent: 15 });
assert.equal(q.adultPerPerson, 38.33); // 33.33 × 1.15 = 38.3295
assert.equal(q.childPerPerson, 19.17); // 19.165 → 19.17
assert.equal(q.total, 134.16); // 3 × 38.33 + 19.17
assert.equal(q.upliftPercent, 15);

// Over 8 adults, or a gap in the bands: no price.
q = quote({ bands, adults: 9 });
assert.deepEqual([q.adultPerPerson, q.total, q.overMax], [null, null, true]);
q = quote({ bands: [{ minPax: 2, maxPax: 8, perPerson: 60 }], adults: 1 });
assert.equal(q.overMax, true);

// Seasons: inclusive ranges, highest uplift wins, no date = ordinary.
const seasons: Season[] = [
  { name: 'Christmas', upliftPercent: 30, ranges: [{ start: '2026-12-20', end: '2027-01-05' }] },
  { name: 'Winter', upliftPercent: 10, ranges: [{ start: '2026-12-01', end: '2027-02-28' }] },
];
assert.equal(seasonFor(seasons, '2026-12-20')?.name, 'Christmas');
assert.equal(seasonFor(seasons, '2027-01-05')?.name, 'Christmas');
assert.equal(seasonFor(seasons, '2027-01-06')?.name, 'Winter');
assert.equal(seasonFor(seasons, '2027-03-01'), null);
assert.equal(seasonFor(seasons, ''), null);
assert.equal(seasonFor(seasons, 'not-a-date'), null);

// Synced Autoura bands (1 Dec 2026): used only when 1–8 are all covered.
const perPax: Band[] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ minPax: n, maxPax: n, perPerson: 200 - n * 10 }));
assert.equal(usableBands(perPax)?.length, 8);
assert.equal(usableBands(perPax.filter((b) => b.minPax !== 5)), null, 'a gap at 5 travellers → no table');
assert.equal(usableBands([]), null);
assert.equal(usableBands(null), null);
assert.equal(usableBands(perPax.map((b) => (b.minPax === 3 ? { ...b, perPerson: 0 } : b))), null, 'a zero price → no table');
assert.equal(fromPrice(perPax), 120);

// Packages priced two to a room (6 Dec 2026): 2, 4, 6 and 8 only; odd numbers are "ask us".
const even = perPax.filter((b) => b.minPax % 2 === 0);
assert.equal(usableBands(even)?.length, 4);
assert.equal(sharedRoomsOnly(even), true);
assert.equal(sharedRoomsOnly(perPax), false);
assert.equal(usableBands(even.filter((b) => b.minPax !== 6)), null, 'a missing even number → no table');
assert.equal(fromPrice(even), 120);
assert.equal(quote({ bands: even, adults: 3 }).total, null);
assert.equal(quote({ bands: even, adults: 4 }).total, 4 * 160);

console.log('price-form: ok');

// Article price tables (tourPriceTable block): sizes in the order given, unpriced sizes dropped, bad input safe.
const shared: Band[] = [2, 4, 6, 8].map((n) => ({ minPax: n, maxPax: n, perPerson: 100 + n }));
assert.deepEqual(priceRows(shared, [2, 3, 8, 2, 9]), [{ adults: 2, perPerson: 102 }, { adults: 8, perPerson: 108 }]);
assert.deepEqual(priceRows(null, [2]), []);
assert.deepEqual(priceRows(shared, undefined), []);
