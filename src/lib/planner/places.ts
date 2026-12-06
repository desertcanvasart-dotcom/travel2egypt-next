/**
 * "Design your own Egypt" — the 15 places on the map.
 * Owner-reviewed table (6 Dec 2026): review/design-your-trip/places-and-travel-tables.md, rows P1–P15.
 * Change a value there and here together.
 */
export const PLACE_IDS = [
  'cairo', 'alexandria', 'el-alamein', 'siwa', 'bahariya', 'fayoum', 'abydos-dendera', 'luxor', 'aswan',
  'abu-simbel', 'hurghada', 'marsa-alam', 'sharm', 'dahab', 'st-catherine',
] as const;
export type PlaceId = (typeof PLACE_IDS)[number];
export type PlaceType = 'History' | 'Culture' | 'Desert' | 'Sea';

export interface Place {
  id: PlaceId;
  name: string;
  type: PlaceType;
  lat: number;
  lng: number;
  /** Fewest nights before the planner warns. 0 = works as a day trip or a stop. */
  minNights: number;
  nights: number;
  months: string;
  note: string;
  /** A trip can start or end here. Otherwise `gateway` is where the traveller flies from. */
  airport: boolean;
  gateway?: PlaceId;
  /** Only makes sense beside this place (day trips). */
  base?: PlaceId;
  /** EN city guide slug, when we have one. */
  guide?: string;
  /** Our own tours there, EN slugs, best first. Titles and prices are read from Sanity. */
  tours: string[];
  /** Map label position. */
  label?: 'left' | 'right' | 'below' | 'above';
}

export const PLACES: Record<PlaceId, Place> = {
  cairo: {
    id: 'cairo', name: 'Cairo & Giza', type: 'History', lat: 30.04, lng: 31.24, minNights: 2, nights: 3, months: 'October to April',
    note: 'Don’t squeeze it into one pyramid day.', airport: true, guide: 'cairo',
    tours: ['pyramids-of-giza-and-grand-egyptian-museum', 'private-tour-memphis-saqqara-and-dahshur', 'nmec-royal-mummies-old-cairo'],
  },
  alexandria: {
    id: 'alexandria', name: 'Alexandria', type: 'History', lat: 31.2, lng: 29.92, minNights: 0, nights: 1, months: 'March, April, October and November',
    note: 'Works as a day from Cairo; better with a night.', airport: false, gateway: 'cairo', guide: 'alexandria', label: 'above',
    tours: ['private-tour-alexandria-day-tour', 'private-tour-2-day-trip-to-alexandria-from-cairo'],
  },
  'el-alamein': {
    id: 'el-alamein', name: 'El Alamein', type: 'History', lat: 30.83, lng: 28.95, minNights: 0, nights: 1, months: 'March to May, September to November',
    note: 'The 1942 battlefield, on the road west.', airport: false, gateway: 'cairo', label: 'below',
    tours: ['desert-horizons-8-day-bahariya-siwa-el-alamein'],
  },
  siwa: {
    id: 'siwa', name: 'Siwa', type: 'Desert', lat: 29.2, lng: 25.52, minNights: 2, nights: 3, months: 'October to March',
    note: 'A long road in, so give it three nights.', airport: false, gateway: 'cairo', guide: 'siwa-oasis',
    tours: ['siwa-oasis-adventure-tour', '3-day-siwa-journey-from-alexandria'],
  },
  bahariya: {
    id: 'bahariya', name: 'Bahariya & White Desert', type: 'Desert', lat: 28.35, lng: 28.87, minNights: 1, nights: 1, months: 'October to April',
    note: 'The night in the desert is the point. December and January nights are close to freezing.', airport: false, gateway: 'cairo', guide: 'bahariya-oasis', label: 'below',
    tours: ['private-tour-2-day-trip-to-bahariya-oasis', '4-days-white-desert-wadi-al-hittan-exploration'],
  },
  fayoum: {
    id: 'fayoum', name: 'Fayoum', type: 'Desert', lat: 29.31, lng: 30.84, minNights: 0, nights: 1, months: 'November to April',
    note: 'A long day from Cairo, better with a night.', airport: false, gateway: 'cairo', guide: 'al-fayoum', label: 'left',
    tours: ['fayoum-desert-adventure', 'meidum-and-hawara-pyramids-from-cairo'],
  },
  'abydos-dendera': {
    id: 'abydos-dendera', name: 'Abydos & Dendera', type: 'History', lat: 26.17, lng: 32.3, minNights: 0, nights: 0, months: 'November to March',
    note: 'Two temples in one long day from Luxor.', airport: false, gateway: 'luxor', base: 'luxor', label: 'left',
    tours: ['dendera-and-abydos-temples-from-luxor'],
  },
  luxor: {
    id: 'luxor', name: 'Luxor', type: 'History', lat: 25.69, lng: 32.64, minNights: 2, nights: 3, months: 'November to March; October and April are warm',
    note: 'The west bank needs an unhurried morning.', airport: true, guide: 'luxor', label: 'left',
    tours: ['private-tour-full-day-to-grand-west-bank', 'day-tour-to-karnak-luxor-temples-luxor-museum', 'skyward-solitude-private-luxor-sunrise-hot-air-balloon-experience'],
  },
  aswan: {
    id: 'aswan', name: 'Aswan', type: 'Culture', lat: 24.09, lng: 32.9, minNights: 1, nights: 2, months: 'November to March; October and April are warm',
    note: 'The slow pace is the point.', airport: true, guide: 'aswan', label: 'left',
    tours: ['aswan-full-day-city-tour', 'nubian-life-private-nubian-village-and-nile-tour-with-motor-boat', 'aswan-felucca-adventure'],
  },
  'abu-simbel': {
    id: 'abu-simbel', name: 'Abu Simbel', type: 'History', lat: 22.34, lng: 31.63, minNights: 0, nights: 0, months: 'November to March',
    note: 'One long day from Aswan.', airport: false, gateway: 'cairo', base: 'aswan', guide: 'abu-simbel', label: 'left',
    tours: ['abu-simbel-by-car-from-aswan', 'abu-simbel-by-plane-from-aswan'],
  },
  hurghada: {
    id: 'hurghada', name: 'Hurghada', type: 'Sea', lat: 27.26, lng: 33.81, minNights: 2, nights: 3, months: 'All year; hottest from June to September',
    note: 'Reliable reefs, easy flights, good for families.', airport: true, guide: 'hurghada', label: 'left',
    tours: ['giftun-island-snorkeling-day-trip-from-hurghada', 'dolphin-full-day-snorkeling-tour-from-hurghada'],
  },
  'marsa-alam': {
    id: 'marsa-alam', name: 'Marsa Alam', type: 'Sea', lat: 25.07, lng: 34.88, minNights: 3, nights: 4, months: 'October, November, April and May; good all year',
    note: 'Quieter reefs, longer to reach.', airport: true, guide: 'marsa-alam', label: 'below',
    tours: ['sataya-reef-marsa-alam-dolphin-house', 'group-snorkeling-adventure-in-marsa-alam'],
  },
  sharm: {
    id: 'sharm', name: 'Sharm El Sheikh', type: 'Sea', lat: 27.92, lng: 34.33, minNights: 2, nights: 3, months: 'October to April; hottest from June to September',
    note: 'Reefs and the Sinai interior.', airport: true, guide: 'sharm-el-sheikh',
    tours: ['diving-sea-trip-in-sharm-el-sheikh', 'ramasside-tours'],
  },
  dahab: {
    id: 'dahab', name: 'Dahab', type: 'Sea', lat: 28.51, lng: 34.51, minNights: 2, nights: 3, months: 'March to May, September to November',
    note: 'A town, not a resort.', airport: false, gateway: 'sharm', guide: 'dahab',
    tours: [],
  },
  'st-catherine': {
    id: 'st-catherine', name: 'St Catherine', type: 'Culture', lat: 28.56, lng: 33.95, minNights: 1, nights: 1, months: 'March to May, September to November',
    note: 'Freezing nights in winter. The monastery is usually closed on Fridays and Sundays.', airport: false, gateway: 'sharm', guide: 'saint-catherine', label: 'left',
    tours: ['private-tour-2-days-1-night-trip-to-saint-catherine-from-cairo'],
  },
};

export const isPlaceId = (s: string): s is PlaceId => (PLACE_IDS as readonly string[]).includes(s);
