/**
 * Turns a list of stops into a trip: how you get from one to the next, nights, days and what to watch for.
 * Pure functions, no React: covered by src/lib/__tests__/planner.test.ts.
 */
import { CRUISE, directLeg, HOTEL_NIGHTS_BESIDE_CRUISE, LEGS, VIA, type Mode } from './legs';
import { isPlaceId, PLACES, type PlaceId } from './places';

export interface Stop {
  id: PlaceId;
  /** null = the planner's suggestion, which changes with the route. */
  nights: number | null;
  /** Day tours the traveller picked there: EN slugs from PLACES[id].tours. */
  tours?: string[];
}
export interface RouteState {
  stops: Stop[];
  /** Nile cruise between Luxor and Aswan. Off = by road. */
  cruise: boolean;
}

export interface TripLeg {
  from: PlaceId;
  to: PlaceId;
  mode: Mode | 'cruise';
  time: string;
  minutes: number;
  cruiseNights?: number;
  note?: string;
}
export interface TripStop {
  id: PlaceId;
  nights: number;
  auto: boolean;
  tours: string[];
  /** Day of the trip you arrive on and leave on, counting from 1. */
  from: number;
  to: number;
  /** Travel from the previous stop, in order. Empty for the first. */
  arrive: TripLeg[];
}
export interface Trip {
  stops: TripStop[];
  /** Added when the route starts or ends somewhere without an airport. */
  start: TripLeg[];
  end: TripLeg[];
  hotelNights: number;
  cruiseNights: number;
  nights: number;
  days: number;
  hasFlight: boolean;
  warnings: string[];
}

export const MAX_NIGHTS = 14;
/** A tour this long takes the day; two shorter ones share one. */
export const FULL_DAY_HOURS = 6;
export const LONG_DRIVE_MINUTES = 300;
/** Several legs in a row, changes included, beyond which one day is not enough. */
export const ONE_DAY_MINUTES = 600;
/** Cost of changing car or plane on the way, so a direct leg wins over a slightly shorter detour. */
const CHANGE_MINUTES = 90;

/** Best way between two places as listed legs, through other places when there is no direct one. */
export function findWay(from: PlaceId, to: PlaceId): TripLeg[] {
  if (from === to) return [];
  const step = (a: PlaceId, b: PlaceId, note?: string): TripLeg => {
    const l = directLeg(a, b)!;
    return { from: a, to: b, mode: l.mode, time: l.time, minutes: l.minutes, note: note ?? l.note };
  };
  const via = VIA.find((v) => (v.a === from && v.b === to) || (v.a === to && v.b === from));
  if (via) {
    const path = via.a === from ? [from, ...via.via, to] : [from, ...[...via.via].reverse(), to];
    return path.slice(1).map((p, i) => step(path[i], p, i === 0 ? via.note : undefined));
  }
  if (directLeg(from, to)) return [step(from, to)];

  // Dijkstra over ~30 legs. Day-trip places are never a way through.
  const best = new Map<PlaceId, { cost: number; path: PlaceId[] }>([[from, { cost: 0, path: [from] }]]);
  const done = new Set<PlaceId>();
  for (;;) {
    let here: PlaceId | null = null;
    for (const [id, b] of best) if (!done.has(id) && (here === null || b.cost < best.get(here)!.cost)) here = id;
    if (here === null) return [];
    const at = best.get(here)!;
    if (here === to) return at.path.slice(1).map((p, i) => step(at.path[i], p));
    done.add(here);
    if (here !== from && PLACES[here].base) continue;
    for (const l of LEGS) {
      const next = l.a === here ? l.b : l.b === here ? l.a : null;
      if (!next || done.has(next)) continue;
      const cost = at.cost + l.minutes + (here === from ? 0 : CHANGE_MINUTES);
      if (cost < (best.get(next)?.cost ?? Infinity)) best.set(next, { cost, path: [...at.path, next] });
    }
  }
}

/** Luxor ↔ Aswan by ship. */
const cruiseLeg = (from: PlaceId, to: PlaceId): TripLeg | null => {
  const nights = CRUISE[`${from}>${to}`];
  return nights ? { from, to, mode: 'cruise', time: `${nights} nights`, minutes: 0, cruiseNights: nights } : null;
};

/** Picking this tour turns the Aswan – Abu Simbel road into the flight the leg's note offers. */
const ABU_SIMBEL_BY_PLANE = 'abu-simbel-by-plane-from-aswan';
const byPlane = (l: TripLeg): TripLeg =>
  [l.from, l.to].sort().join() === 'abu-simbel,aswan' ? { from: l.from, to: l.to, mode: 'flight', time: '40–45 min', minutes: 45 } : l;

/** Days the picked tours fill. A tour we know no length for is left out. */
function tourDays(tours: string[], hours: Record<string, number>): number {
  return Math.ceil(tours.reduce((n, t) => n + (!hours[t] ? 0 : hours[t] >= FULL_DAY_HOURS ? 1 : 0.5), 0));
}

/** `hours` = length of each day tour by slug: picked tours stretch the suggested nights. */
export function buildTrip({ stops, cruise }: RouteState, hours: Record<string, number> = {}): Trip {
  let arrivals: TripLeg[][] = [];
  for (let i = 0; i < stops.length; i++) {
    const to = stops[i].id;
    if (i === 0) { arrivals.push([]); continue; }
    const prev = stops[i - 1].id;
    const go = (from: PlaceId): TripLeg[] => {
      const c = cruise ? cruiseLeg(from, to) : null;
      return c ? [c] : findWay(from, to);
    };
    // A day trip goes on to the next stop when there is a direct way, and otherwise back to where it started.
    const base = i >= 2 ? stops[i - 2].id : null;
    const dayTripBack = PLACES[prev].base && (stops[i - 1].nights ?? PLACES[prev].nights) === 0 && base
      && (base === to || (PLACES[prev].base === base && !directLeg(prev, to)));
    arrivals.push(dayTripBack ? [...findWay(prev, base!), ...(base === to ? [] : go(base!))] : go(prev));
  }

  if (stops.some((s) => s.tours?.includes(ABU_SIMBEL_BY_PLANE))) arrivals = arrivals.map((way) => way.map(byPlane));

  const cruiseEnds = new Set(arrivals.flat().filter((l) => l.mode === 'cruise').flatMap((l) => [l.from, l.to]));
  let day = 1;
  const tripStops: TripStop[] = stops.map((s, i) => {
    const tours = s.tours ?? [];
    const usual = cruiseEnds.has(s.id) ? HOTEL_NIGHTS_BESIDE_CRUISE : PLACES[s.id].nights;
    // A day-trip place is its own tour: picking it adds no night there.
    const nights = s.nights ?? (PLACES[s.id].base ? usual : Math.max(usual, tourDays(tours, hours)));
    const from = day + arrivals[i].reduce((n, l) => n + (l.cruiseNights ?? 0), 0);
    day = from + nights;
    return { id: s.id, auto: s.nights === null, nights, tours, from, to: day, arrive: arrivals[i] };
  });

  const first = stops[0] && PLACES[stops[0].id];
  const last = stops.length ? PLACES[stops[stops.length - 1].id] : undefined;
  const start = first && !first.airport ? findWay(first.gateway!, first.id) : [];
  const end = last && !last.airport ? findWay(last.id, last.gateway!) : [];
  const legs = [...start, ...arrivals.flat(), ...end];

  const hotelNights = tripStops.reduce((n, s) => n + s.nights, 0);
  const cruiseNights = legs.reduce((n, l) => n + (l.cruiseNights ?? 0), 0);
  const nights = hotelNights + cruiseNights;

  const warnings: string[] = [];
  for (const s of tripStops) {
    const p = PLACES[s.id];
    const min = cruiseEnds.has(s.id) ? 0 : p.minNights;
    if (s.nights < min) warnings.push(`${p.name} needs at least ${min} ${min === 1 ? 'night' : 'nights'}.`);
    const busy = tourDays(s.tours, hours);
    if (!p.base && busy > Math.max(1, s.nights)) warnings.push(`Your tours in ${p.name} fill ${busy} days. Add a night there, or leave one out.`);
  }
  stops.forEach((s, i) => {
    const base = PLACES[s.id].base;
    if (!base) return;
    const beside = [stops[i - 1]?.id, stops[i + 1]?.id];
    if (beside.includes(base) || (s.id === 'abydos-dendera' && beside.includes('hurghada'))) return;
    warnings.push(`${PLACES[s.id].name} is a day from ${PLACES[base].name}. Put the two next to each other.`);
  });
  const longSeen = new Set<string>();
  for (const l of legs) {
    const key = [l.from, l.to].sort().join();
    if (l.mode !== 'drive' || l.minutes <= LONG_DRIVE_MINUTES || longSeen.has(key)) continue;
    longSeen.add(key);
    warnings.push(`${PLACES[l.from].name} to ${PLACES[l.to].name} is a long day on the road: ${l.time}.`);
  }
  tripStops.forEach((s, i) => {
    const way = s.arrive;
    if (way.length < 2 || way.some((l) => l.mode === 'cruise')) return;
    if (way.reduce((n, l) => n + l.minutes, 0) + CHANGE_MINUTES * (way.length - 1) <= ONE_DAY_MINUTES) return;
    warnings.push(`${PLACES[stops[i - 1].id].name} to ${PLACES[s.id].name} is too much for one day. We’d add a night in ${PLACES[way[way.length - 1].from].name} on the way.`);
  });

  return {
    stops: tripStops, start, end, hotelNights, cruiseNights, nights,
    days: stops.length ? nights + 1 : 0,
    hasFlight: legs.some((l) => l.mode === 'flight'),
    warnings,
  };
}

/** Adds a place. Day trips go right after their base, which is added too when it is missing. */
export function addPlace(stops: Stop[], id: PlaceId): Stop[] {
  if (stops.some((s) => s.id === id)) return stops;
  const stop: Stop = { id, nights: null };
  const base = PLACES[id].base;
  if (!base) return [...stops, stop];
  const at = stops.findIndex((s) => s.id === base);
  return at < 0 ? [...stops, { id: base, nights: null }, stop] : [...stops.slice(0, at + 1), stop, ...stops.slice(at + 1)];
}

/** Picks or drops a day tour. Picking one adds its place; a day-trip place holds one tour (by car or by plane). */
export function toggleTour(stops: Stop[], id: PlaceId, slug: string): Stop[] {
  return addPlace(stops, id).map((s) => {
    if (s.id !== id) return s;
    const had = s.tours ?? [];
    const tours = had.includes(slug) ? had.filter((t) => t !== slug) : PLACES[id].base ? [slug] : [...had, slug];
    return { id: s.id, nights: s.nights, ...(tours.length ? { tours } : {}) };
  });
}

/** Removes a place, with the day trips that hang on it. */
export function removePlace(stops: Stop[], id: PlaceId): Stop[] {
  return stops.filter((s) => s.id !== id && PLACES[s.id].base !== id);
}

export function moveStop(stops: Stop[], index: number, by: -1 | 1): Stop[] {
  const to = index + by;
  if (!stops[index] || !stops[to]) return stops;
  const next = [...stops];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export const clampNights = (n: number) => Math.max(0, Math.min(MAX_NIGHTS, Math.round(n)));

// ---------- the route in the link: ?route=cairo,luxor-2,aswan&nile=road&tours=<slug>,<slug> ----------
export function toQuery({ stops, cruise }: RouteState): string {
  if (!stops.length) return '';
  const route = stops.map((s) => (s.nights === null ? s.id : `${s.id}-${s.nights}`)).join(',');
  const tours = stops.flatMap((s) => s.tours ?? []).join(',');
  return `?route=${route}${cruise ? '' : '&nile=road'}${tours ? `&tours=${tours}` : ''}`;
}

export function fromQuery(query: string): RouteState {
  const q = new URLSearchParams(query);
  const stops: Stop[] = [];
  for (const part of (q.get('route') ?? '').slice(0, 400).split(',')) {
    const m = part.trim().match(/^([a-z-]+?)(?:-(\d{1,2}))?$/);
    if (!m || !isPlaceId(m[1]) || stops.some((s) => s.id === m[1])) continue;
    stops.push({ id: m[1], nights: m[2] === undefined ? null : clampNights(Number(m[2])) });
  }
  for (const slug of new Set((q.get('tours') ?? '').slice(0, 4000).split(','))) {
    const stop = stops.find((s) => PLACES[s.id].tours.includes(slug));
    if (stop && !(PLACES[stop.id].base && stop.tours)) stop.tours = [...(stop.tours ?? []), slug];
  }
  return { stops, cruise: q.get('nile') !== 'road' };
}
