/** Writes every route the "Find my Egypt" quiz can suggest, for review: npx tsx scripts/planner-quiz-routes.ts */
import { writeFileSync } from 'node:fs';
import { BANDS, INTERESTS, QUIZ_ROUTES, type Band } from '../src/lib/planner/quiz';
import { PLACES } from '../src/lib/planner/places';
import { buildTrip, fromQuery } from '../src/lib/planner/route';

const out = [
  '# Find my Egypt: every route the quiz can suggest', '',
  `${QUIZ_ROUTES.length} routes. Written by \`scripts/planner-quiz-routes.ts\` from \`src/lib/planner/quiz.ts\`; don’t edit by hand.`, '',
  'How a route is chosen:', '',
  '- Only routes of the chosen length are considered.',
  '- It picks the one that matches the most interests. The first interest chosen counts a little more.',
  '- May to September: no Siwa, Bahariya or Fayoum, and the visitor is told why.',
  '- A first visit of 6 days or more always includes Cairo.',
  '- Relaxed prefers fewer hotels; full prefers more places.',
  '- Families are steered away from Siwa, Bahariya and St Catherine, but can still get them.',
  '- "Simple and local" leans towards Siwa, Fayoum and Dahab. "Luxury" leans towards a Nile cruise.',
  '- St Catherine is less likely from December to February.',
  '- No route uses the Bahariya–Siwa permit road. Every route ends at an airport.', '',
];
let n = 0;
for (const band of Object.keys(BANDS) as Band[]) {
  out.push(`## ${band} days`, '', '| # | Name | Route | Days | Matches | Better for |', '|---|---|---|---|---|---|');
  for (const r of QUIZ_ROUTES.filter((x) => x.band === band)) {
    const t = buildTrip(fromQuery(r.route));
    const stops = t.stops.map((s) => {
      const c = s.arrive.find((l) => l.mode === 'cruise');
      return `${c ? `*Nile cruise ${c.cruiseNights}n* → ` : ''}${PLACES[s.id].name} ${s.nights ? `${s.nights}n` : PLACES[s.id].base ? '(day trip)' : '(no hotel night)'}`;
    }).join(' → ');
    out.push(`| Q${++n} | ${r.title} | ${stops} | ${t.days} | ${r.fits.map((f) => INTERESTS[f]).join(', ')} | ${r.visit === 'first' ? 'First visit' : r.visit === 'return' ? 'Returning' : 'Anyone'} |`);
  }
  out.push('');
}
writeFileSync('review/design-your-trip/quiz-routes.md', out.join('\n'));
console.log(`${n} routes written`);
