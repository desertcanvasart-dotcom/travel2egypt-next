/** A travel tip shows only tours chosen for it; a new tip shows none (15 Dec 2026). */
import assert from 'node:assert/strict';
import { TIP_TOURS, travelTipTourSlugs } from '../curatedTours';

for (const tip of ['a-new-tip', 'when-something-goes-wrong-in-egypt', 'toilets-in-egypt', null]) {
  assert.deepEqual(travelTipTourSlugs(tip), [], `${tip} must show no tours`);
}
for (const [tip, tours] of Object.entries(TIP_TOURS)) {
  assert.ok(tours.length === 2 || tours.length === 3, `${tip}: two or three tours`);
  assert.equal(new Set(tours).size, tours.length, `${tip}: repeated tour`);
}
console.log(`tip-tours: ${Object.keys(TIP_TOURS).length} tips with picks`);
