/**
 * A planner route as the team reads it: in the enquiry email, Autoura, the leads table and the WhatsApp message.
 * Only known places survive (fromQuery), so nothing a visitor types reaches the team through here.
 */
import { PLACES, type PlaceId } from './places';
import { buildTrip, fromQuery, toQuery } from './route';

export interface RouteSummary {
  /** "Cairo & Giza 3 nights → Luxor 1 night → Nile cruise 4 nights → Aswan 1 night · 10 days" */
  text: string;
  /** Opens the same route, with the nights fixed as they were when it was sent. */
  path: string;
  days: number;
  cruise: boolean;
  stops: Array<{ id: PlaceId; nights: number }>;
}

const nights = (n: number) => (n === 0 ? 'no night' : `${n} ${n === 1 ? 'night' : 'nights'}`);

export function routeSummary(query: string | null | undefined): RouteSummary | null {
  const route = fromQuery(query ?? '');
  if (!route.stops.length) return null;
  const trip = buildTrip(route);
  const stops = trip.stops.map((s) => ({ id: s.id, nights: s.nights }));
  const parts = trip.stops.flatMap((s) => [
    ...s.arrive.filter((l) => l.cruiseNights).map((l) => `Nile cruise ${nights(l.cruiseNights!)}`),
    `${PLACES[s.id].name} ${nights(s.nights)}`,
  ]);
  return {
    text: `${parts.join(' → ')} · ${trip.days} ${trip.days === 1 ? 'day' : 'days'}`,
    path: `/design-your-trip${toQuery({ stops, cruise: route.cruise })}`,
    days: trip.days,
    cruise: trip.cruiseNights > 0,
    stops,
  };
}
