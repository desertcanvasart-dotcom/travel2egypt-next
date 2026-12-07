'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { LeadForm } from '@/components/leads/LeadForm';
import { TrackedWhatsApp } from '@/components/nav/TrackedWhatsApp';
import { TripQuiz } from '@/components/planner/TripQuiz';
import { Price } from '@/components/Price';
import { Link } from '@/i18n/navigation';
import { whatsappUrl } from '@/lib/concierge/constants';
import { arc, CRUISE_PATH, LAND_PATH, MAP_H, MAP_W, NILE_PATH, project } from '@/lib/planner/map';
import { PLACE_IDS, PLACES, type PlaceId } from '@/lib/planner/places';
import { addPlace, buildTrip, clampNights, fromQuery, moveStop, removePlace, toggleTour, toQuery, type RouteState, type Stop, type TripLeg } from '@/lib/planner/route';
import { similarPackage, type PricedPackage } from '@/lib/planner/similar';
import { routeSummary } from '@/lib/planner/summary';

/** `hours` is set on day tours only: those can be picked. Longer trips are shown as links. */
export interface PlannerTour { slug: string; title: string; hours?: number; length?: string }

const STARTERS: Array<{ label: string; route: string }> = [
  { label: 'First visit: Cairo and the Nile', route: '?route=cairo,luxor,aswan' },
  { label: 'The Nile, then the Red Sea', route: '?route=cairo,aswan,luxor,hurghada' },
  { label: 'Desert and oases', route: '?route=cairo,bahariya,siwa,el-alamein' },
];

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

function legText(l: TripLeg): string {
  if (l.mode === 'cruise') return `Nile cruise to ${PLACES[l.to].name}, ${l.time} on board`;
  return `${l.mode === 'flight' ? 'Fly' : 'Drive'} to ${PLACES[l.to].name}${l.time ? `, ${l.time}` : ''}`;
}

function Legs({ legs }: { legs: TripLeg[] }) {
  return (
    <ul className="tp-legs">
      {legs.map((l) => (
        <li key={`${l.from}-${l.to}`} data-mode={l.mode}>
          {legText(l)}
          {l.note ? <small>{l.note}</small> : null}
        </li>
      ))}
    </ul>
  );
}

export function TripPlanner({ tours, packages }: { tours: Record<string, PlannerTour>; packages: PricedPackage[] }) {
  const [route, setRoute] = useState<RouteState>({ stops: [], cruise: true });
  const [open, setOpen] = useState<PlaceId | null>(null);
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  // The page is cached, so the route in the link is read in the browser.
  useEffect(() => {
    setRoute(fromQuery(window.location.search));
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${toQuery(route)}`);
    setCopied(false);
  }, [route, ready]);

  const hours = useMemo(() => Object.fromEntries(Object.values(tours).flatMap((t) => (t.hours ? [[t.slug, t.hours]] : []))), [tours]);
  const trip = useMemo(() => buildTrip(route, hours), [route, hours]);
  // Sent with the nights as shown: the server doesn't know the tours' lengths, so it couldn't work them out again.
  const query = toQuery({ stops: trip.stops, cruise: route.cruise });
  const summary = useMemo(() => routeSummary(query, (slug) => tours[slug]?.title), [query, tours]);
  const similar = useMemo(() => similarPackage(trip, packages), [trip, packages]);
  const legs = [...trip.start, ...trip.stops.flatMap((s) => s.arrive), ...trip.end];
  const order = new Map(trip.stops.map((s, i) => [s.id, i + 1]));
  const hasNileChoice = trip.stops.some((s, i) => {
    const pair = [trip.stops[i - 1]?.id, s.id].sort().join();
    return pair === 'aswan,luxor' || s.arrive.some((l) => [l.from, l.to].sort().join() === 'aswan,luxor');
  });

  const setStops = (fn: (stops: Stop[]) => Stop[]) => setRoute((r) => ({ ...r, stops: fn(r.stops) }));
  const setNights = (id: PlaceId, nights: number) =>
    setStops((stops) => stops.map((s) => (s.id === id ? { ...s, nights: clampNights(nights) } : s)));
  // One tap adds the place. The map stays where it is, so the next tap can follow.
  const tap = (id: PlaceId) => {
    setOpen(id);
    setStops((s) => addPlace(s, id));
  };
  const show = (id: PlaceId) => {
    setOpen(id);
    // From the route list: the panel sits under the map, so bring it into view.
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const place = open ? PLACES[open] : null;
  const placeTours = place ? place.tours.map((s) => tours[s]).filter(Boolean) : [];
  const dayTours = placeTours.filter((t) => t.hours);
  const longTrips = placeTours.filter((t) => !t.hours);
  const picked = (place && trip.stops.find((s) => s.id === place.id)?.tours) || [];

  return (
    <div className="tp-grid">
      {ready ? <TripQuiz current={toQuery(route)} onRoute={(r) => { setRoute(r); setOpen(null); }} /> : null}
      <section className="tp-mapcol" aria-label="Map of Egypt">
        <svg className="tp-map" viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="group" aria-label="Places you can add">
          <path className="tp-land" d={LAND_PATH} />
          <path className="tp-nile" d={NILE_PATH} />
          {legs.map((l, i) => (
            <path
              key={`${i}-${l.from}-${l.to}`}
              className="tp-line"
              data-mode={l.mode}
              d={l.mode === 'cruise' ? CRUISE_PATH : arc(PLACES[l.from], PLACES[l.to], l.mode === 'flight' ? 0.16 : 0.04)}
            />
          ))}
          {PLACE_IDS.map((id) => {
            const p = PLACES[id];
            const [x, y] = project(p.lng, p.lat);
            const n = order.get(id);
            const side = p.label ?? 'right';
            const at = { left: [-15, 5], right: [15, 5], above: [0, -16], below: [0, 27] }[side];
            return (
              <g
                key={id}
                className="tp-pin"
                data-on={n ? '' : undefined}
                data-open={open === id ? '' : undefined}
                transform={`translate(${x} ${y})`}
                role="button"
                tabIndex={0}
                aria-label={n ? `${p.name}, stop ${n}` : `Add ${p.name}`}
                aria-pressed={open === id}
                onClick={() => tap(id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(id); } }}
              >
                <circle className="tp-hit" r="24" />
                <circle className="tp-dot" r={n ? 12 : 7} />
                {n ? <text className="tp-num" textAnchor="middle" y="5">{n}</text> : null}
                <text className="tp-name" x={at[0]} y={at[1]} textAnchor={side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle'}>{p.name}</text>
              </g>
            );
          })}
        </svg>

        <div className="tp-place" ref={panel} aria-live="polite">
          {place ? (
            <>
              <h2>{place.name}</h2>
              {order.has(place.id) ? <p className="tp-added">Stop {order.get(place.id)} on your route</p> : null}
              <p>{place.note}</p>
              <dl>
                <div><dt>Suggested</dt><dd>{place.nights ? plural(place.nights, 'night') : 'Day trip'}</dd></div>
                <div><dt>Best months</dt><dd>{place.months}</dd></div>
              </dl>
              {dayTours.length ? (
                <fieldset className="tp-pick">
                  <legend>{place.base ? 'How would you like to go?' : 'Pick your tours'}</legend>
                  {dayTours.map((t) => (
                    <div key={t.slug}>
                      <label>
                        <input type="checkbox" checked={picked.includes(t.slug)} onChange={() => setStops((s) => toggleTour(s, place.id, t.slug))} />
                        <span>{t.title}{t.length ? <small>{t.length}</small> : null}</span>
                      </label>
                      <Link href={`/${t.slug}`} target="_blank" aria-label={`See ${t.title}`}>See it</Link>
                    </div>
                  ))}
                </fieldset>
              ) : null}
              {longTrips.length ? (
                <>
                  <h3>Longer trips we run there</h3>
                  <ul className="tp-tours">
                    {longTrips.map((t) => <li key={t.slug}><Link href={`/${t.slug}`} target="_blank">{t.title}</Link></li>)}
                  </ul>
                </>
              ) : null}
              <div className="tp-actions">
                {order.has(place.id) ? (
                  <button type="button" className="tp-btn tp-btn--quiet" onClick={() => setStops((s) => removePlace(s, place.id))}>Remove from my route</button>
                ) : (
                  <button type="button" className="tp-btn" onClick={() => setStops((s) => addPlace(s, place.id))}>Add to my route</button>
                )}
                {place.guide ? <Link href={`/guide/${place.guide}`} target="_blank">Read the {place.name} guide</Link> : null}
              </div>
            </>
          ) : (
            <p className="tp-hint">Tap a place on the map to add it. Tap another and it joins the same trip.</p>
          )}
        </div>
      </section>

      <section className="tp-route" aria-label="Your route">
        <h2>Your route</h2>
        {!ready ? <p>Loading your route…</p> : trip.stops.length === 0 ? (
          <>
            <p>Nothing here yet. Tap a place on the map, or start from one of these and change it.</p>
            <ul className="tp-starters">
              {STARTERS.map((s) => (
                <li key={s.label}><button type="button" onClick={() => setRoute(fromQuery(s.route))}>{s.label}</button></li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="tp-total">
              <strong>{plural(trip.days, 'day')}</strong>
              <span>
                {plural(trip.hotelNights, 'hotel night')}
                {trip.cruiseNights ? `, ${plural(trip.cruiseNights, 'cruise night')}` : ''}
              </span>
            </p>

            {trip.start.length ? <div className="tp-edge">Arrive in {PLACES[trip.start[0].from].name}<Legs legs={trip.start} /></div> : null}
            <ol className="tp-stops">
              {trip.stops.map((s, i) => {
                const p = PLACES[s.id];
                return (
                  <li key={s.id}>
                    {s.arrive.length ? <Legs legs={s.arrive} /> : null}
                    <div className="tp-stop">
                      <button type="button" className="tp-stop__name" onClick={() => show(s.id)}><span>{i + 1}</span>{p.name}<small>{s.from === s.to ? `Day ${s.from}` : `Days ${s.from}–${s.to}`}</small></button>
                      <div className="tp-nights">
                        <button type="button" aria-label={`One night less in ${p.name}`} disabled={s.nights === 0} onClick={() => setNights(s.id, s.nights - 1)}>−</button>
                        <output>{s.nights === 0 ? 'No night' : plural(s.nights, 'night')}</output>
                        <button type="button" aria-label={`One night more in ${p.name}`} onClick={() => setNights(s.id, s.nights + 1)}>+</button>
                      </div>
                      <div className="tp-move">
                        <button type="button" aria-label={`Move ${p.name} earlier`} disabled={i === 0} onClick={() => setStops((x) => moveStop(x, i, -1))}>↑</button>
                        <button type="button" aria-label={`Move ${p.name} later`} disabled={i === trip.stops.length - 1} onClick={() => setStops((x) => moveStop(x, i, 1))}>↓</button>
                        <button type="button" aria-label={`Remove ${p.name}`} onClick={() => setStops((x) => removePlace(x, s.id))}>×</button>
                      </div>
                      <div className="tp-chosen">
                        {s.tours.some((t) => tours[t]) ? <ul>{s.tours.map((t) => (tours[t] ? <li key={t}>{tours[t].title}</li> : null))}</ul> : null}
                        {p.tours.some((t) => tours[t]?.hours) ? (
                          <button type="button" className="tp-text" aria-label={`${s.tours.length ? 'Change' : 'Pick'} tours in ${p.name}`} onClick={() => show(s.id)}>{s.tours.length ? 'Change tours' : 'Pick tours'}</button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="tp-edge">
              {trip.end.length ? <Legs legs={trip.end} /> : null}
              Fly home from {PLACES[trip.end.at(-1)?.to ?? trip.stops[trip.stops.length - 1].id].name}
            </div>

            {hasNileChoice ? (
              <label className="tp-check">
                <input type="checkbox" checked={route.cruise} onChange={(e) => { const cruise = e.target.checked; setRoute((r) => ({ ...r, cruise })); }} />
                Take a Nile cruise between Luxor and Aswan
              </label>
            ) : null}

            {trip.warnings.length ? (
              <div className="tp-warn" role="status">
                <h3>Worth knowing</h3>
                <ul>{trip.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
              </div>
            ) : null}

            <div className="tp-price">
              {similar ? (
                <>
                  <p>Similar trips from <strong><Price eur={similar.priceFrom} /></strong> per person</p>
                  <p><Link href={`/${similar.slug}`} target="_blank">{similar.title}</Link>, {plural(similar.days, 'day')}</p>
                </>
              ) : (
                <p>None of our ready-made trips is close to this one, so we’d price it for you.</p>
              )}
              {trip.hasFlight ? <p><small>Domestic flights are quoted separately, as fares change with the season.</small></p> : null}
            </div>

            <div className="tp-actions">
              <button type="button" className="tp-btn" onClick={copy}>{copied ? 'Link copied' : 'Copy the link to this route'}</button>
              <button type="button" className="tp-text" onClick={() => setRoute({ stops: [], cruise: true })}>Start again</button>
            </div>
          </>
        )}
      </section>

      {summary ? (
        <section className="tp-send" aria-labelledby="h-planner-send">
          <div>
            <h2 id="h-planner-send">Send us this route</h2>
            <p>We’ll check it, suggest anything we’d change, and send back a day-by-day plan with a firm price. It’s free, with no obligation.</p>
            <p className="tp-send__route">{summary.text}</p>
            {summary.tours ? <p>With: {summary.tours}</p> : null}
            <p>
              Rather talk it through?{' '}
              <TrackedWhatsApp
                href={whatsappUrl(`Hello, I’ve planned this route through Egypt: ${summary.text}${summary.tours ? `\nTours: ${summary.tours}` : ''}\nhttps://travel2egypt.org${summary.path}`)}
                location="planner"
              >
                Send this route on WhatsApp
              </TrackedWhatsApp>
            </p>
          </div>
          <LeadForm source="planner" locale="en" tone="light" headingId="h-planner-send" prefill={{ kind: 'trip', route: query, durationDays: summary.days }} />
        </section>
      ) : null}
    </div>
  );
}
