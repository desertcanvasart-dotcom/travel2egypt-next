/**
 * Travel between places. Owner-reviewed table (6 Dec 2026), rows L1–L35 of
 * review/design-your-trip/places-and-travel-tables.md. One way, both directions, no airport waiting time.
 * Pairs that only work through another place (Cairo–Dahab, Hurghada–Sharm…) are not listed: route.ts finds the way.
 */
import type { PlaceId } from './places';

export type Mode = 'flight' | 'drive';
export interface Leg {
  a: PlaceId;
  b: PlaceId;
  mode: Mode;
  /** Longest usual time in minutes: what the long-drive warning and the way-finding use. */
  minutes: number;
  time: string;
  note?: string;
}

const L = (a: PlaceId, b: PlaceId, mode: Mode, minutes: number, time: string, note?: string): Leg => ({ a, b, mode, minutes, time, note });

export const LEGS: Leg[] = [
  L('cairo', 'luxor', 'flight', 60, '1 h', 'Or the overnight sleeper train'),
  L('cairo', 'aswan', 'flight', 80, '1 h 20', 'Or the overnight sleeper train'),
  L('cairo', 'alexandria', 'drive', 180, '2.5–3 h', 'Or the train, 2–2.5 h'),
  L('cairo', 'el-alamein', 'drive', 180, '2.5–3 h'),
  L('cairo', 'siwa', 'drive', 600, '8–10 h', 'Break the drive at El Alamein or Marsa Matruh'),
  L('cairo', 'bahariya', 'drive', 240, '4 h'),
  L('cairo', 'fayoum', 'drive', 120, '1.5–2 h'),
  L('cairo', 'hurghada', 'flight', 60, '1 h', 'Or by road, 5–6 h'),
  L('cairo', 'marsa-alam', 'flight', 65, 'just over 1 h'),
  // Owner, 6 Dec: guests can count on this direct flight. No time on our pages yet, so none is shown.
  L('cairo', 'abu-simbel', 'flight', 120, ''),
  L('cairo', 'sharm', 'flight', 60, '1 h'),
  L('cairo', 'st-catherine', 'drive', 420, '7 h'),
  L('alexandria', 'el-alamein', 'drive', 120, '1.5–2 h'),
  L('alexandria', 'siwa', 'drive', 600, '8–10 h with stops', 'Through El Alamein and Marsa Matruh'),
  L('el-alamein', 'siwa', 'drive', 450, '6.5–7.5 h', 'Through Marsa Matruh'),
  L('fayoum', 'bahariya', 'drive', 240, '4 h'),
  L('bahariya', 'siwa', 'drive', 420, '6–7 h', 'This road needs a permit, which we arrange. The UK government advises against all but essential travel on it, so check your insurance.'),
  L('luxor', 'aswan', 'drive', 240, '4 h', 'You can stop at Edfu and Kom Ombo'),
  L('luxor', 'abydos-dendera', 'drive', 150, 'Dendera 1 h, Abydos 2.5 h'),
  L('aswan', 'abu-simbel', 'drive', 210, '3.5 h', 'Or a flight, 40–45 min'),
  L('luxor', 'hurghada', 'drive', 300, '4–5 h'),
  L('luxor', 'marsa-alam', 'drive', 300, '4–5 h'),
  L('aswan', 'marsa-alam', 'drive', 300, '4–5 h'),
  L('hurghada', 'marsa-alam', 'drive', 240, '3–4 h'),
  L('abydos-dendera', 'hurghada', 'drive', 240, '3.5–4 h'),
  // Owner, 6 Dec: guests can count on this direct flight.
  L('luxor', 'sharm', 'flight', 60, 'about 1 h'),
  L('sharm', 'dahab', 'drive', 90, '1–1.5 h'),
  L('sharm', 'st-catherine', 'drive', 180, '3 h'),
  L('dahab', 'st-catherine', 'drive', 120, '2 h'),
];

/** Pairs where the reviewed way is not the quickest on paper. */
export const VIA: Array<{ a: PlaceId; b: PlaceId; via: PlaceId[]; note?: string }> = [
  { a: 'aswan', b: 'hurghada', via: ['luxor'], note: 'Better with a night in Luxor' },
];

/** Nile cruise nights by direction. */
export const CRUISE: Partial<Record<`${PlaceId}>${PlaceId}`, number>> = { 'luxor>aswan': 4, 'aswan>luxor': 3 };
/** Suggested hotel nights in Luxor and in Aswan beside a cruise (owner, 6 Dec). */
export const HOTEL_NIGHTS_BESIDE_CRUISE = 1;

export const directLeg = (a: PlaceId, b: PlaceId): Leg | undefined =>
  LEGS.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
