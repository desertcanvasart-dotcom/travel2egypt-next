/**
 * Per-person tier pricing for the price calculator (owner rules, 15 Nov 2026).
 * Pure: no I/O, EUR in and EUR out (the page converts for display).
 *
 * - The price is per person, set by the number of ADULTS (the band that
 *   contains that count). The calculator offers 1–8 adults; 9 or more (or a
 *   count no band covers) is "ask us" — no price.
 * - Children do not count toward the group size: each paying child pays 50% of
 *   the adult per-person rate for that adult count; the youngest go free.
 *   Ages (owner, 30 Nov 2026): DAY TOURS — under 6 free, 6–11 half price;
 *   PACKAGES — under 2 free (the page adds the infant's domestic flight note),
 *   2–11 half price. `children` = the paying children, `infants` = the free ones.
 * - "From" = the lowest band price for 1–8 adults (normally the 8-person rate).
 * - Peak dates: per person × (1 + uplift / 100), rounded to the cent; when a
 *   date falls in more than one season the highest uplift wins (Autoura's
 *   feedSeasons rule: matchBy departure_date, overlap highest_wins).
 */

export interface Band {
  minPax: number;
  maxPax: number;
  perPerson: number;
}

export interface SeasonRange {
  start: string;
  end: string;
}
export interface Season {
  name: string;
  upliftPercent: number;
  ranges: SeasonRange[];
}

export const MAX_ADULTS = 8;
export const CHILD_SHARE = 0.5;

const cents = (n: number) => Math.round(n * 100) / 100;

/** The band for an adult count, or null (none covers it, or over 8). */
export function bandFor(bands: Band[], adults: number): Band | null {
  if (!Number.isInteger(adults) || adults < 1 || adults > MAX_ADULTS) return null;
  return bands.find((b) => b.minPax <= adults && adults <= b.maxPax) ?? null;
}

/** The per-person price at each of these adult counts, in order; counts with no price are dropped. */
export function priceRows(bands: unknown, adults: unknown): Array<{ adults: number; perPerson: number }> {
  const usable = usableBands(bands as Band[] | null | undefined);
  if (!usable || !Array.isArray(adults)) return [];
  return [...new Set(adults as number[])].flatMap((n) => {
    const band = bandFor(usable, n);
    return band ? [{ adults: n, perPerson: band.perPerson }] : [];
  });
}

/** Lowest per-person price among the bands a 1–8 adult group can book. */
export function fromPrice(bands: Band[]): number | null {
  const prices = bands.filter((b) => b.minPax <= MAX_ADULTS && b.perPerson > 0).map((b) => b.perPerson);
  return prices.length ? Math.min(...prices) : null;
}

/** The season a departure date (YYYY-MM-DD) falls in; highest uplift wins. */
export function seasonFor(seasons: Season[], date: string | null | undefined): Season | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  let best: Season | null = null;
  for (const s of seasons) {
    if (!(s.upliftPercent > 0)) continue;
    // ISO dates compare correctly as strings; ranges are inclusive at both ends.
    if (s.ranges.some((r) => r.start <= date && date <= r.end) && (!best || s.upliftPercent > best.upliftPercent)) best = s;
  }
  return best;
}

export interface Quote {
  /** Per adult (EUR, uplift applied); null when there is no price ("ask us"). */
  adultPerPerson: number | null;
  /** Per child aged 2–11 (EUR); null with adultPerPerson. */
  childPerPerson: number | null;
  /** Adults × adult rate + children × child rate (EUR); infants free. */
  total: number | null;
  /** True for 9+ adults or a count no band covers: show "ask us". */
  overMax: boolean;
  upliftPercent: number;
}

export function quote({
  bands,
  adults,
  children = 0,
  infants = 0,
  upliftPercent = 0,
}: {
  bands: Band[];
  adults: number;
  children?: number;
  infants?: number;
  upliftPercent?: number;
}): Quote {
  void infants; // under 2: free (no price line)
  const uplift = upliftPercent > 0 ? upliftPercent : 0;
  const band = bandFor(bands, adults);
  if (!band) return { adultPerPerson: null, childPerPerson: null, total: null, overMax: true, upliftPercent: uplift };
  const adultPerPerson = cents(band.perPerson * (1 + uplift / 100));
  const childPerPerson = cents(adultPerPerson * CHILD_SHARE);
  const kids = Math.max(0, Math.floor(children));
  const total = cents(adultPerPerson * adults + childPerPerson * kids);
  return { adultPerPerson, childPerPerson, total, overMax: false, upliftPercent: uplift };
}

/**
 * Bands the calculator can use: whole numbers, 1–8 covered without gaps. Packages may leave out 1, 3, 5 and 7
 * (owner, 6 Dec 2026): someone then has a room alone and there is no single supplement yet, so those are "ask us".
 * Every even number must still be there.
 */
export function usableBands(bands: Band[] | null | undefined): Band[] | null {
  if (!bands?.length) return null;
  const ok = bands.filter(
    (b) => Number.isInteger(b.minPax) && Number.isInteger(b.maxPax) && b.minPax >= 1 && b.maxPax >= b.minPax && b.perPerson > 0,
  );
  const missing = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => !bandFor(ok, n));
  return missing.length === 0 || isSharedRooms(missing) ? ok : null;
}

const isSharedRooms = (missing: number[]) => missing.join() === '1,3,5,7';

/** True when the tour is priced for 2, 4, 6 and 8 adults only (two to a room). */
export function sharedRoomsOnly(bands: Band[]): boolean {
  return isSharedRooms([1, 2, 3, 4, 5, 6, 7, 8].filter((n) => !bandFor(bands, n)));
}
