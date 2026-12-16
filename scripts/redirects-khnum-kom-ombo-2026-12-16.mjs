/**
 * Owner, 16 Dec 2026: there is no Khnum temple at Kom Ombo; it is at Esna. The two invented pages
 * (monument page and guide page, EN/ES/JA) 301 to the Temple of Khnum at Esna guide.
 * Hand edit of migration/redirect-map.generated.ts (never redirect-map:regenerate).
 *   node scripts/redirects-khnum-kom-ombo-2026-12-16.mjs [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';

const EN = '/guide/esna/the-temple-of-khnum-at-esna';
const ES = '/es/guide/esna/templo-de-jnum-esna';
const JA = '/ja/guide/esuna/esuna-no-kunumu-shinden';
const NEW = {
  '/wiki/monuments/khnum-temple': EN,
  '/guide/kom-ombo/khnum-temple': EN,
  '/khnum-temple': EN,
  '/es/wiki/monuments/templo-de-khnum-en-kom-ombo': ES,
  '/es/wiki/monuments/khnum-temple': ES,
  '/es/guide/kom-ombo/templo-de-khnum-2': ES,
  '/es/guide/kom-ombo/khnum-temple': ES,
  '/ja/wiki/monuments/コム・オンボのクヌム神殿': JA,
  '/ja/wiki/monuments/khnum-temple': JA,
  '/ja/guide/komu-ombo/kunumu-shinden': JA,
};
// Rows that pointed at the retired pages now go straight to Esna (no chains).
const RETARGET = {
  '/ja/guide/komu-ombo/khnum-temple': JA,
  '/kom-ombo-travel-guide/khnum-temple': EN,
  '/es/guia-de-viaje-de-kom-ombo/templo-de-khnum': ES,
  '/es/templo-de-khnum': ES,
  '/ja/クヌム神殿': JA,
};
const FILE = 'migration/redirect-map.generated.ts';
let src = readFileSync(FILE, 'utf8');
for (const [s, d] of Object.entries(RETARGET)) {
  const re = new RegExp(`("source": "${s}",\\n\\s+"destination": ")([^"]+)(")`, 'g');
  const n = [...src.matchAll(re)].length;
  if (n !== 1) throw new Error(`${s}: ${n} rows`);
  src = src.replace(re, `$1${d}$3`);
}
const START = 'export const redirects: RedirectRule[] = [\n';
if (!src.includes(START)) throw new Error('start not found');
let rows = '';
for (const [s, d] of Object.entries(NEW)) {
  if (src.includes(`"source": "${s}"`)) { console.log('already there', s); continue; }
  rows += `  {\n    "source": "${s}",\n    "destination": "${d}",\n    "permanent": true\n  },\n`;
}
src = src.replace(START, START + rows);
const left = src.match(/"destination": "[^"]*(khnum-temple|templo-de-khnum-en-kom-ombo|kom-ombo\/templo-de-khnum|komu-ombo\/kunumu)[^"]*"/g);
if (left) throw new Error('still pointing at retired pages: ' + left);
if (process.argv.includes('--apply')) { writeFileSync(FILE, src); console.log('written'); } else console.log('DRY RUN', rows);
