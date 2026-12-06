/** Hand-drawn outline of Egypt (lng, lat), simplified for a small SVG: no map library, no tiles. */
const K = 60; // px per degree of latitude
const COS = Math.cos((27 * Math.PI) / 180);
const WEST = 24.45;
const NORTH = 31.95;
export const MAP_W = 745;
export const MAP_H = 615;

export const project = (lng: number, lat: number): [number, number] => [
  Math.round((lng - WEST) * K * COS * 10) / 10 + 4,
  Math.round((NORTH - lat) * K * 10) / 10 + 4,
];

type P = [number, number];
const LAND: P[] = [
  // Mediterranean, west to east
  [25.15, 31.65], [25.9, 31.62], [26.45, 31.5], [27.0, 31.45], [27.35, 31.37], [27.9, 31.1], [28.45, 31.06], [28.95, 30.84], [29.45, 30.93],
  [29.9, 31.21], [30.1, 31.32], [30.35, 31.5], [30.7, 31.41], [31.05, 31.6], [31.5, 31.45], [31.85, 31.52], [32.1, 31.3], [32.3, 31.26],
  [32.75, 31.05], [33.15, 31.1], [33.45, 31.13], [33.8, 31.15], [34.22, 31.32],
  // Sinai, down the Gulf of Aqaba
  [34.4, 30.85], [34.55, 30.4], [34.9, 29.49], [34.72, 29.1], [34.62, 28.75], [34.52, 28.5], [34.43, 28.1], [34.3, 27.85], [34.22, 27.74],
  // up the Gulf of Suez
  [33.95, 27.85], [33.6, 28.22], [33.28, 28.6], [33.2, 28.95], [32.9, 29.3], [32.68, 29.6], [32.6, 29.95], [32.5, 29.93],
  // down the Red Sea coast
  [32.35, 29.6], [32.62, 29.1], [32.65, 28.9], [32.9, 28.45], [33.1, 28.3], [33.4, 27.95], [33.56, 27.75], [33.68, 27.4], [33.83, 27.2], [33.95, 26.75],
  [34.1, 26.4], [34.3, 26.08], [34.6, 25.6], [34.9, 25.05], [35.15, 24.6], [35.4, 24.1], [35.5, 23.95], [35.45, 23.6], [35.6, 23.2], [35.65, 22.9], [36.1, 22.6], [36.5, 22.3], [36.87, 22.0],
  // Sudan and Libya borders
  [25.0, 22.0], [25.0, 29.2], [24.75, 29.9], [24.95, 30.6], [24.95, 31.3],
];
const NILE: P[] = [
  [31.25, 22.0], [31.65, 22.35], [32.1, 22.75], [32.6, 23.1], [32.85, 23.6], [32.89, 24.09], [32.92, 24.45], [32.88, 24.98], [32.55, 25.29], [32.63, 25.69],
  [32.8, 25.95], [32.72, 26.16], [32.3, 26.1], [31.95, 26.3], [31.7, 26.56], [31.3, 27.0], [31.0, 27.4], [30.75, 28.1], [30.9, 28.6], [31.15, 29.05], [31.28, 29.6], [31.23, 30.05],
];
const ROSETTA: P[] = [[31.23, 30.05], [31.1, 30.2], [30.8, 30.6], [30.65, 31.0], [30.37, 31.46]];
const DAMIETTA: P[] = [[31.1, 30.2], [31.25, 30.55], [31.4, 31.0], [31.82, 31.5]];

const line = (pts: P[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${project(x, y).join(' ')}`).join('');
export const LAND_PATH = `${line(LAND)}Z`;
export const NILE_PATH = [NILE, ROSETTA, DAMIETTA].map(line).join('');

/** The river between Luxor and Aswan, for drawing a cruise. */
export const CRUISE_PATH = line(NILE.slice(5, 10));
/** A gentle curve between two places. */
export function arc(a: { lng: number; lat: number }, b: { lng: number; lat: number }, bend: number): string {
  const [x1, y1] = project(a.lng, a.lat);
  const [x2, y2] = project(b.lng, b.lat);
  const cx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const cy = (y1 + y2) / 2 + (x2 - x1) * bend;
  return `M${x1} ${y1}Q${Math.round(cx)} ${Math.round(cy)} ${x2} ${y2}`;
}
