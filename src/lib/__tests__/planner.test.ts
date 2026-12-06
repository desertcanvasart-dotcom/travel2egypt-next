import { leadTeamEmail } from '@/lib/email/templates';
import { normalizeLead } from '@/lib/leads/schema';
import { routeSummary } from '@/lib/planner/summary';
import assert from 'node:assert/strict';
import { LEGS } from '../planner/legs';
import { PLACE_IDS, PLACES, type PlaceId } from '../planner/places';
import { addPlace, buildTrip, findWay, fromQuery, moveStop, removePlace, toQuery, type Stop } from '../planner/route';
import { PACKAGE_PLACES, similarPackage } from '../planner/similar';

const stops = (...ids: PlaceId[]): Stop[] => ids.map((id) => ({ id, nights: null }));
const trip = (...ids: PlaceId[]) => buildTrip({ stops: stops(...ids), cruise: true });
const way = (a: PlaceId, b: PlaceId) => [a, ...findWay(a, b).map((l) => l.to)].join('>');

// Data: every pair is listed once; places without an airport have a gateway that has one.
assert.equal(new Set(LEGS.map((l) => [l.a, l.b].sort().join())).size, LEGS.length);
for (const id of PLACE_IDS) {
  const p = PLACES[id];
  assert.equal(p.id, id);
  if (!p.airport) assert.ok(p.gateway && PLACES[p.gateway].airport, `${id} gateway`);
  assert.ok(p.minNights <= p.nights);
}
// Every place can be reached from every other, in both directions, and the way joins up.
for (const a of PLACE_IDS) for (const b of PLACE_IDS) if (a !== b) {
  const legs = findWay(a, b);
  assert.ok(legs.length, `${a} → ${b}`);
  assert.equal(legs[0].from, a); assert.equal(legs.at(-1)!.to, b);
  legs.slice(1).forEach((l, i) => assert.equal(l.from, legs[i].to));
}
// The reviewed indirect routes.
assert.equal(way('cairo', 'dahab'), 'cairo>sharm>dahab');
assert.equal(way('hurghada', 'sharm'), 'hurghada>cairo>sharm'); // no direct flight to count on (owner, 6 Dec)
assert.equal(way('marsa-alam', 'sharm'), 'marsa-alam>cairo>sharm');
assert.equal(way('luxor', 'sharm'), 'luxor>sharm');
assert.equal(way('aswan', 'hurghada'), 'aswan>luxor>hurghada');
assert.equal(way('hurghada', 'aswan'), 'hurghada>luxor>aswan');
assert.equal(way('alexandria', 'luxor'), 'alexandria>cairo>luxor');

// Cruise: 4 nights south, 3 north, one hotel night at each end; by road the usual nights come back.
const south = trip('cairo', 'luxor', 'aswan');
assert.deepEqual([south.cruiseNights, south.hotelNights, south.days], [4, 5, 10]);
assert.equal(trip('cairo', 'aswan', 'luxor').cruiseNights, 3);
const road = buildTrip({ stops: stops('cairo', 'luxor', 'aswan'), cruise: false });
assert.deepEqual([road.cruiseNights, road.hotelNights, road.days], [0, 8, 9]);
assert.deepEqual(south.warnings, []);

// Abu Simbel: back to Aswan before the cruise north, or straight on to Cairo by air.
const north = trip('cairo', 'aswan', 'abu-simbel', 'luxor');
assert.deepEqual(north.stops[3].arrive.map((l) => `${l.from}>${l.to}:${l.mode}`), ['abu-simbel>aswan:drive', 'aswan>luxor:cruise']);
assert.deepEqual(trip('aswan', 'abu-simbel', 'cairo').stops[2].arrive.map((l) => l.mode), ['flight']);
assert.deepEqual(trip('cairo', 'abu-simbel', 'aswan').warnings, []);
assert.ok(trip('cairo', 'abu-simbel').warnings.some((w) => w.includes('Aswan')));
// Abydos and Dendera: on to Hurghada, or back to Luxor and then the ship.
assert.deepEqual(trip('luxor', 'abydos-dendera', 'hurghada').stops[2].arrive.map((l) => l.from), ['abydos-dendera']);
assert.deepEqual(trip('luxor', 'abydos-dendera', 'aswan').stops[2].arrive.map((l) => l.mode), ['drive', 'cruise']);

// Start and end at an airport.
const siwa = trip('cairo', 'siwa');
assert.deepEqual(siwa.end.map((l) => l.to), ['cairo']);
assert.equal(siwa.warnings.filter((w) => w.includes('long day')).length, 1); // same road both ways, said once
assert.deepEqual(trip('dahab').start.map((l) => l.from), ['sharm']);
assert.equal(trip('cairo', 'luxor').end.length, 0);
assert.ok(findWay('bahariya', 'siwa')[0].note?.includes('permit'));
assert.ok(buildTrip({ stops: [{ id: 'siwa', nights: 1 }], cruise: true }).warnings.some((w) => w.includes('at least 2 nights')));
assert.deepEqual([buildTrip({ stops: [], cruise: true }).days, trip('cairo').days], [0, 4]);

// Adding, removing, moving.
assert.deepEqual(addPlace(stops('cairo'), 'abu-simbel').map((s) => s.id), ['cairo', 'aswan', 'abu-simbel']);
assert.deepEqual(addPlace(stops('aswan', 'luxor'), 'abu-simbel').map((s) => s.id), ['aswan', 'abu-simbel', 'luxor']);
assert.equal(addPlace(stops('cairo'), 'cairo').length, 1);
assert.deepEqual(removePlace(stops('cairo', 'aswan', 'abu-simbel'), 'aswan').map((s) => s.id), ['cairo']);
assert.deepEqual(moveStop(stops('cairo', 'luxor'), 0, 1).map((s) => s.id), ['luxor', 'cairo']);
assert.deepEqual(moveStop(stops('cairo', 'luxor'), 1, 1).map((s) => s.id), ['cairo', 'luxor']);

// The link: round trip, and rubbish is dropped.
const state = { stops: [{ id: 'cairo', nights: null }, { id: 'abu-simbel', nights: 0 }, { id: 'marsa-alam', nights: 12 }] as Stop[], cruise: false };
assert.deepEqual(fromQuery(toQuery(state)), state);
assert.deepEqual(fromQuery('?route=cairo,<script>,paris,cairo-2,luxor-99').stops, [{ id: 'cairo', nights: null }, { id: 'luxor', nights: 14 }]);
assert.equal(toQuery({ stops: [], cruise: true }), '');

// Similar trips: real overlap and length, never an unpriced package.
const pkg = (slug: string, days: number, priceFrom: number) => ({ slug, title: slug, days, priceFrom });
const all = [pkg('cairo-and-nile-cruise-tour', 8, 1565), pkg('10-days-nile-dreamer-tour-experience', 10, 1985), pkg('11-day-the-splendor-of-egypt-tour', 11, 2680), pkg('4-day-history-culture-escape', 4, 520)];
assert.equal(similarPackage(south, all)?.slug, '10-days-nile-dreamer-tour-experience');
assert.equal(similarPackage(trip('cairo'), all)?.slug, '4-day-history-culture-escape');
assert.equal(similarPackage(siwa, all), null);
assert.equal(similarPackage(trip('cairo'), [pkg('4-day-history-culture-escape', 4, 0)]), null);
assert.equal(similarPackage(buildTrip({ stops: [], cruise: true }), all), null);
for (const places of Object.values(PACKAGE_PLACES)) assert.ok(places.length);

// Several legs in one go: says when a night on the way is needed, and stays quiet when it is not.
const tooMuch = (t: ReturnType<typeof trip>) => t.warnings.filter((w) => w.includes('too much for one day'));
assert.deepEqual(tooMuch(trip('aswan', 'hurghada')), ['Aswan to Hurghada is too much for one day. We’d add a night in Luxor on the way.']);
assert.equal(tooMuch(trip('st-catherine', 'siwa'))[0].includes('a night in Cairo'), true);
assert.equal(tooMuch(trip('hurghada', 'sharm')).length, 0);
assert.equal(tooMuch(trip('cairo', 'aswan', 'luxor', 'hurghada')).length, 0);

// The enquiry: readable route, nights fixed in the link, unknown places dropped.
const sum = routeSummary('?route=cairo,luxor,aswan')!;
assert.equal(sum.text, 'Cairo & Giza 3 nights → Luxor 1 night → Nile cruise 4 nights → Aswan 1 night · 10 days');
assert.equal(sum.path, '/design-your-trip?route=cairo-3,luxor-1,aswan-1');
assert.equal(routeSummary(sum.path.split('/design-your-trip')[1])!.text, sum.text);
assert.equal(routeSummary('?route=cairo,luxor,aswan&nile=road')!.text.includes('cruise'), false);
assert.equal(routeSummary('?route=paris'), null);
assert.equal(routeSummary(null), null);
const lead = (b: object) => { const r = normalizeLead({ email: 'a@b.co', source: 'planner', kind: 'trip', ...b }); assert.ok(r.ok === true); return r.lead; };
const sent = lead({ enquiryType: 'custom_route', route: '?route=cairo,luxor-2&nile=road' });
assert.deepEqual([sent.source, sent.enquiryType, sent.route], ['planner', 'custom_route', '?route=cairo,luxor-2&nile=road']);
assert.equal(lead({ enquiryType: 'custom_route', route: '?route=<b>x</b>' }).route, null);
assert.equal(lead({ route: '?route=cairo' }).route, null);
const mail = leadTeamEmail({
  reference: 'T2E-TEST01', kind: 'trip', source: 'planner', locale: 'en', email: 'a@b.co', whatsapp: null, when: 'March 2027', days: '10-14',
  party: '2 adults', budget: null, tour: null, tourUrl: null, notes: null, pagePath: '/design-your-trip', utm: {}, enquiryType: 'custom_route',
  route: { text: sum.text, url: `https://travel2egypt.org${sum.path}` },
});
assert.ok(mail.subject.includes('Own-route enquiry'));
assert.ok(mail.text.includes(`Route: ${sum.text}\nSee it on the map: https://travel2egypt.org${sum.path}`));
console.log('planner: ok');
