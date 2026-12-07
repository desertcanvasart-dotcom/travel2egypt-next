/**
 * "Find my Egypt": seven questions that end in a starting route for the planner.
 * The answers only choose between the routes listed here, so every possible result can be read and reviewed:
 * review/design-your-trip/quiz-routes.md (written by scripts/planner-quiz-routes.ts). Change a route, write it again.
 */
import { PLACES, type PlaceId } from './places';
import { buildTrip, fromQuery, type RouteState } from './route';

export const INTERESTS = {
  temples: 'Temples and tombs',
  museums: 'Museums',
  nile: 'Sailing on the Nile',
  desert: 'Desert and stars',
  diving: 'Diving and snorkelling',
  beach: 'Beach and rest',
  food: 'Food and markets',
  local: 'Everyday life and villages',
  adventure: 'Hiking and adventure',
  slow: 'Slow days',
} as const;
export type Interest = keyof typeof INTERESTS;
export const MAX_INTERESTS = 3;

export type Band = '3-5' | '6-9' | '10-14' | '15+';
export const BANDS: Record<Band, [min: number, max: number]> = { '3-5': [3, 5], '6-9': [6, 9], '10-14': [10, 14], '15+': [15, 21] };

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export interface Answers {
  who: 'solo' | 'couple' | 'family' | 'friends';
  days: Band;
  /** 1–12, or 0 for flexible. */
  month: number;
  interests: Interest[];
  pace: 'relaxed' | 'balanced' | 'packed';
  stay: 'simple' | 'comfortable' | 'luxury';
  visit: 'first' | 'return';
}

export type Option = { value: string; label: string; hint?: string };
export interface Question { key: keyof Answers; title: string; hint?: string; options: Option[] }

export const QUESTIONS: Question[] = [
  { key: 'who', title: 'Who’s travelling?', options: [
    { value: 'solo', label: 'Just me' }, { value: 'couple', label: 'Two of us' },
    { value: 'family', label: 'Family with children' }, { value: 'friends', label: 'A group of friends' },
  ] },
  { key: 'days', title: 'How many days do you have?', options: [
    { value: '3-5', label: '3 to 5 days', hint: 'One or two places' }, { value: '6-9', label: '6 to 9 days', hint: 'Enough for Cairo and the Nile' },
    { value: '10-14', label: '10 to 14 days', hint: 'Time for the sea or the desert too' }, { value: '15+', label: '15 days or more', hint: 'Several sides of Egypt' },
  ] },
  { key: 'month', title: 'When would you like to go?', options: [
    ...MONTHS.map((label, i) => ({ value: String(i + 1), label })), { value: '0', label: 'I’m flexible' },
  ] },
  { key: 'interests', title: 'What are you most looking forward to?', hint: `Choose up to ${MAX_INTERESTS}.`,
    options: Object.entries(INTERESTS).map(([value, label]) => ({ value, label })) },
  { key: 'pace', title: 'What pace suits you?', options: [
    { value: 'relaxed', label: 'Relaxed', hint: 'Fewer hotels, free afternoons' }, { value: 'balanced', label: 'Balanced', hint: 'Full days and quiet evenings' },
    { value: 'packed', label: 'Full', hint: 'More places and early starts' },
  ] },
  { key: 'stay', title: 'How do you like to stay?', options: [
    { value: 'simple', label: 'Simple and local', hint: 'Lodges and guesthouses where we can' }, { value: 'comfortable', label: 'Comfortable', hint: 'Good hotels in good places' },
    { value: 'luxury', label: 'Luxury', hint: 'The finest hotels and boats' },
  ] },
  { key: 'visit', title: 'Have you been to Egypt before?', options: [
    { value: 'first', label: 'No, it’s my first time' }, { value: 'return', label: 'Yes, I’ve been' },
  ] },
];

export interface QuizRoute {
  title: string;
  band: Band;
  /** The planner's own link format. Every route ends at an airport and never uses the Bahariya–Siwa permit road. */
  route: string;
  fits: Interest[];
  /** Set when the route suits only first-time or only returning visitors better. */
  visit?: Answers['visit'];
}

const R = (band: Band, title: string, route: string, fits: Interest[], visit?: Answers['visit']): QuizRoute => ({ band, title, route: `?route=${route}`, fits, visit });

/** On a tie the earlier route wins. */
export const QUIZ_ROUTES: QuizRoute[] = [
  R('3-5', 'Cairo and Luxor', 'cairo-2,luxor-2', ['temples', 'museums'], 'first'),
  R('3-5', 'Cairo without rushing', 'cairo-4', ['temples', 'museums', 'food', 'local', 'slow']),
  R('3-5', 'Alexandria and Cairo', 'alexandria-1,cairo-3', ['museums', 'food', 'local']),
  R('3-5', 'Fayoum and Cairo', 'fayoum-1,cairo-3', ['desert', 'local', 'temples', 'adventure']),
  R('3-5', 'Fayoum, the White Desert and Cairo', 'fayoum-1,bahariya-1,cairo-2', ['desert', 'adventure']),
  R('3-5', 'A short Nile cruise', 'aswan-1,luxor-0', ['nile', 'temples', 'slow']),
  R('3-5', 'Luxor and Aswan', 'luxor-2,aswan-2&nile=road', ['temples', 'local', 'food', 'museums'], 'return'),
  R('3-5', 'A few days on the Red Sea', 'hurghada-4', ['beach', 'diving', 'slow']),
  R('3-5', 'Dahab and Sharm', 'dahab-2,sharm-2', ['diving', 'beach', 'local', 'slow'], 'return'),
  R('3-5', 'St Catherine and the Red Sea', 'st-catherine-1,sharm-3', ['adventure', 'diving'], 'return'),

  R('6-9', 'Cairo and a Nile cruise', 'cairo-3,aswan-1,luxor-1', ['temples', 'nile', 'museums', 'slow'], 'first'),
  R('6-9', 'Cairo, Abu Simbel and a Nile cruise', 'cairo-2,aswan-2,abu-simbel-0,luxor-1', ['temples', 'nile', 'local'], 'first'),
  R('6-9', 'Cairo, Luxor and Aswan by road', 'cairo-3,luxor-3,aswan-2&nile=road', ['temples', 'museums', 'food', 'local']),
  R('6-9', 'Cairo, Luxor and the Red Sea', 'cairo-3,luxor-2,hurghada-3', ['temples', 'museums', 'beach', 'diving']),
  R('6-9', 'Cairo and the Red Sea', 'cairo-3,hurghada-4', ['museums', 'food', 'beach', 'diving', 'slow']),
  R('6-9', 'Fayoum, Cairo and Luxor', 'fayoum-1,cairo-3,luxor-3', ['desert', 'temples', 'museums', 'local']),
  R('6-9', 'Fayoum, the White Desert and Cairo', 'fayoum-1,bahariya-2,cairo-3', ['desert', 'adventure', 'museums', 'food']),
  R('6-9', 'Siwa and the north coast', 'alexandria-2,siwa-3,el-alamein-1,cairo-2', ['desert', 'local', 'slow', 'food'], 'return'),
  R('6-9', 'Cairo and Sinai', 'cairo-2,dahab-3,st-catherine-1,sharm-2', ['adventure', 'diving', 'beach']),
  R('6-9', 'Cairo and the quieter Red Sea', 'cairo-2,marsa-alam-5', ['diving', 'beach', 'slow'], 'return'),
  R('6-9', 'Alexandria and Cairo', 'alexandria-2,cairo-4', ['museums', 'food', 'local', 'slow']),
  R('6-9', 'Upper Egypt and the sea', 'luxor-2,aswan-2,marsa-alam-4&nile=road', ['temples', 'local', 'diving', 'beach'], 'return'),
  R('6-9', 'Abydos, Dendera and a Nile cruise', 'luxor-3,abydos-dendera-0,aswan-1', ['temples', 'nile', 'slow'], 'return'),

  R('10-14', 'Cairo, Abu Simbel and a Nile cruise', 'cairo-3,aswan-2,abu-simbel-0,luxor-2', ['temples', 'nile', 'museums', 'local', 'slow'], 'first'),
  R('10-14', 'The Nile, then the Red Sea', 'cairo-3,aswan-1,luxor-1,hurghada-4', ['temples', 'nile', 'museums', 'beach', 'diving', 'slow']),
  R('10-14', 'Alexandria, Cairo and a Nile cruise', 'alexandria-1,cairo-3,aswan-2,luxor-2', ['temples', 'nile', 'museums', 'food', 'local']),
  R('10-14', 'The White Desert and the Nile', 'fayoum-1,bahariya-1,cairo-3,aswan-1,luxor-2', ['desert', 'temples', 'nile', 'museums', 'adventure']),
  R('10-14', 'Siwa, Cairo and Luxor', 'alexandria-2,siwa-3,el-alamein-1,cairo-3,luxor-3', ['desert', 'temples', 'museums', 'food', 'local'], 'return'),
  R('10-14', 'Cairo, Luxor and Sinai', 'cairo-3,luxor-3,dahab-3,st-catherine-1,sharm-2', ['temples', 'museums', 'adventure', 'diving', 'beach']),
  R('10-14', 'Cairo, Upper Egypt and the quieter Red Sea', 'cairo-2,luxor-3,aswan-2,marsa-alam-5&nile=road', ['temples', 'food', 'local', 'diving', 'beach']),
  R('10-14', 'Abydos, Dendera and a Nile cruise', 'cairo-2,luxor-3,abydos-dendera-0,aswan-2', ['temples', 'nile', 'museums', 'local', 'slow'], 'return'),
  R('10-14', 'Cairo and Sinai', 'cairo-3,dahab-4,st-catherine-1,sharm-2', ['museums', 'food', 'adventure', 'diving', 'beach', 'slow'], 'return'),
  R('10-14', 'Siwa and the north, slowly', 'alexandria-2,siwa-4,el-alamein-1,cairo-4', ['desert', 'local', 'museums', 'food', 'slow'], 'return'),
  R('10-14', 'Cairo and a week by the sea', 'cairo-3,hurghada-7', ['museums', 'food', 'beach', 'diving', 'slow']),
  R('10-14', 'The White Desert, Cairo and Dahab', 'fayoum-1,bahariya-1,cairo-3,dahab-3,sharm-2', ['desert', 'museums', 'food', 'adventure', 'diving', 'beach']),

  R('15+', 'Alexandria to the Red Sea', 'alexandria-2,cairo-3,aswan-2,abu-simbel-0,luxor-2,hurghada-4', ['temples', 'nile', 'museums', 'food', 'local', 'beach', 'diving']),
  R('15+', 'The Nile and the sea, slowly', 'cairo-4,aswan-2,luxor-3,hurghada-5', ['temples', 'nile', 'museums', 'food', 'beach', 'diving', 'slow']),
  R('15+', 'The desert, the Nile and the sea', 'fayoum-1,bahariya-1,cairo-3,aswan-2,abu-simbel-0,luxor-2,hurghada-4', ['desert', 'temples', 'nile', 'museums', 'adventure', 'beach', 'diving']),
  R('15+', 'Siwa and the Nile', 'alexandria-2,siwa-3,el-alamein-1,cairo-3,aswan-2,abu-simbel-0,luxor-2', ['desert', 'temples', 'nile', 'museums', 'food', 'local', 'slow'], 'return'),
  R('15+', 'The Nile and Sinai', 'cairo-3,aswan-2,abu-simbel-0,luxor-2,dahab-3,st-catherine-1,sharm-2', ['temples', 'nile', 'museums', 'adventure', 'diving', 'beach']),
  R('15+', 'Upper Egypt and the quieter Red Sea', 'cairo-3,luxor-3,aswan-3,marsa-alam-6&nile=road', ['temples', 'museums', 'food', 'local', 'diving', 'beach', 'slow']),
  R('15+', 'Siwa, Cairo and Dahab', 'alexandria-2,siwa-4,el-alamein-1,cairo-3,dahab-3,sharm-2', ['desert', 'museums', 'food', 'local', 'diving', 'beach', 'slow'], 'return'),
];

const DESERT: PlaceId[] = ['siwa', 'bahariya', 'fayoum'];
/** What each place has at least some of, so the result never says a route leaves out something it includes. */
const SOME_OF: Record<PlaceId, Interest[]> = {
  cairo: ['temples', 'museums', 'nile', 'food', 'local'],
  alexandria: ['temples', 'museums', 'food', 'local'],
  'el-alamein': ['museums', 'beach'],
  siwa: ['temples', 'desert', 'food', 'local', 'adventure', 'slow'],
  bahariya: ['desert', 'local', 'adventure'],
  fayoum: ['temples', 'desert', 'local', 'adventure'],
  'abydos-dendera': ['temples'],
  luxor: ['temples', 'museums', 'nile', 'food', 'local'],
  aswan: ['temples', 'museums', 'nile', 'food', 'local', 'slow'],
  'abu-simbel': ['temples'],
  hurghada: ['diving', 'beach', 'slow'],
  'marsa-alam': ['diving', 'beach', 'slow'],
  sharm: ['diving', 'beach', 'slow'],
  dahab: ['diving', 'beach', 'local', 'adventure', 'slow'],
  'st-catherine': ['desert', 'adventure'],
};
/** Long roads or cold camps: less easy with children. */
const HARD_WITH_CHILDREN: PlaceId[] = ['siwa', 'bahariya', 'st-catherine'];
const LODGES: PlaceId[] = ['siwa', 'fayoum', 'dahab'];
/** The reviewed months for our desert places run from October to April. */
const desertTooHot = (m: number) => m >= 5 && m <= 9;

/** Worked out once per route. */
const FACTS = new Map(QUIZ_ROUTES.map((r) => {
  const state = fromQuery(r.route);
  const ids = state.stops.map((s) => s.id);
  const has = (list: PlaceId[]) => list.some((p) => ids.includes(p));
  return [r, {
    ids, trip: buildTrip(state), hotels: state.stops.filter((s) => s.nights !== 0).length,
    desert: has(DESERT), hardWithChildren: has(HARD_WITH_CHILDREN), lodges: has(LODGES),
  }];
}));

function score(r: QuizRoute, a: Answers): number {
  const f = FACTS.get(r)!;
  let n = 0;
  // The first choice counts a little more than the others.
  a.interests.forEach((i, at) => { if (r.fits.includes(i)) n += at === 0 ? 4.5 : 4; });
  if (r.visit) n += r.visit === a.visit ? 1.5 : -3;
  if (a.pace === 'relaxed') n -= f.hotels * 0.6;
  if (a.pace === 'packed') n += f.hotels * 0.5;
  if (a.who === 'family' && f.hardWithChildren) n -= 2.5;
  if (a.stay === 'simple' && f.lodges) n += 0.75;
  if (a.stay === 'luxury' && f.trip.cruiseNights) n += 0.75;
  // Freezing nights on the mountain.
  if (a.month !== 0 && (a.month === 12 || a.month <= 2) && f.ids.includes('st-catherine')) n -= 1.5;
  return n;
}

export interface QuizResult { title: string; route: string; state: RouteState; days: number; why: string[] }

// Several labels already have an "and" in them, so commas only.
const list = (xs: Interest[]) => xs.map(lower).join(', ');
const lower = (i: Interest) => INTERESTS[i].replace(/^[A-Z]/, (c) => c.toLowerCase());

export function findMyEgypt(a: Answers): QuizResult {
  const possible = QUIZ_ROUTES.filter((r) => r.band === a.days
    && !(desertTooHot(a.month) && FACTS.get(r)!.desert)
    // A first trip of six days or more always sees Cairo and Giza.
    && !(a.visit === 'first' && a.days !== '3-5' && !FACTS.get(r)!.ids.includes('cairo')));
  // Never a route with nothing they asked for, unless the season leaves no other.
  const wanted = possible.filter((r) => a.interests.some((i) => r.fits.includes(i)));
  const [best] = (wanted.length ? wanted : possible)
    .map((r) => [r, score(r, a)] as const)
    .reduce((top, x) => (x[1] > top[1] ? x : top));

  const { ids, trip } = FACTS.get(best)!;
  const met = a.interests.filter((i) => best.fits.includes(i));
  const missed = a.interests.filter((i) => !best.fits.includes(i));
  const hotDesert = missed.includes('desert') && desertTooHot(a.month);
  const some = (i: Interest) => ids.some((p) => SOME_OF[p].includes(i));
  const less = missed.filter((i) => some(i) && !(i === 'desert' && hotDesert));
  const none = missed.filter((i) => !some(i) && !(i === 'desert' && hotDesert));
  const month = MONTHS[a.month - 1];
  const inland = ids.some((p) => p === 'cairo' || p === 'luxor' || p === 'aswan');

  const why: string[] = [];
  if (met.length) why.push(`It has what you asked for: ${list(met)}.`);
  if (hotDesert) why.push(`We’ve left the desert out because it’s too hot in ${month}. October to April is the time for it.`);
  if (less.length) why.push(`There’s less time for: ${list(less)}.`);
  if (none.length) why.push(`It leaves out: ${list(none)}.`);
  if (a.month >= 5 && a.month <= 9 && inland) why.push(`Away from the sea it’s hot in ${month}, so plan on early starts.`);
  if ([12, 1].includes(a.month) && ids.includes('bahariya')) why.push(`Desert nights in ${month} are close to freezing.`);
  if ([12, 1, 2].includes(a.month) && ids.includes('st-catherine')) why.push(`Nights at St Catherine are freezing in ${month}.`);
  if (a.month === 0) {
    const key = (['siwa', 'bahariya', 'luxor', 'cairo'] as const).find((p) => ids.includes(p)) ?? ids[0];
    why.push(`Best months for ${PLACES[key].name}: ${PLACES[key].months.replace(/^[A-Z](?=ll year)/, 'a')}.`);
  }
  if (a.stay === 'luxury' && trip.cruiseNights) why.push('You could sail on a dahabiya, a small sailing boat, instead of a cruise ship. The nights may change.');
  return { title: best.title, route: best.route, state: fromQuery(best.route), days: trip.days, why };
}

/** Every combination of answers, for the tests and the review list. With three interests, each takes a turn at being first. */
export function* allAnswers(): Generator<Answers> {
  const keys = Object.keys(INTERESTS) as Interest[];
  const picks: Interest[][] = [];
  for (const a of keys) {
    picks.push([a]);
    for (const b of keys) if (b !== a) {
      picks.push([a, b]);
      for (const c of keys) if (c !== a && c !== b && b < c) picks.push([a, b, c]);
    }
  }
  for (const days of Object.keys(BANDS) as Band[])
    for (const who of ['solo', 'couple', 'family', 'friends'] as const)
      for (let month = 0; month <= 12; month++)
        for (const interests of picks)
          for (const pace of ['relaxed', 'balanced', 'packed'] as const)
            for (const stay of ['simple', 'comfortable', 'luxury'] as const)
              for (const visit of ['first', 'return'] as const) yield { who, days, month, interests, pace, stay, visit };
}
