/**
 * Follow-up to ten-tours-flights-out-2026-12-06.mjs: the essay on the 7-day tour (wp-page-136519) still said the
 * Luxor–Cairo flight was part of the package. EN/ES/JA, one sentence each. No price field is touched.
 *   node --env-file=<.env> scripts/itinerary-format/7-day-essay-flight-out-2026-12-06.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const ID = 'wp-page-136519';
const EDITS = {
  en: ['three nights aboard a five-star cruise vessel between Aswan and Luxor, the sleeper train south and the Luxor–Cairo flight are all part of the package.',
    'three nights aboard a five-star cruise vessel between Aswan and Luxor and the sleeper train south are all part of the package; the Luxor–Cairo flight is quoted separately.'],
  es: ['tres noches a bordo de un crucero cinco estrellas entre Asuán y Luxor, el tren nocturno al sur y el vuelo Luxor–El Cairo forman parte del paquete.',
    'tres noches a bordo de un crucero cinco estrellas entre Asuán y Luxor y el tren nocturno al sur forman parte del paquete; el vuelo Luxor–El Cairo se cotiza aparte.'],
  ja: ['寝台列車の南下、ルクソール—カイロの国内線が含まれます。', '寝台列車の南下が含まれます。ルクソール—カイロの国内線は別途お見積もりします。'],
};
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
if (await c.getDocument(`drafts.${ID}`)) throw new Error('draft exists');
const d = await c.getDocument(ID);
const body = structuredClone(d.body);
for (const [l, [from, to]] of Object.entries(EDITS)) {
  const spans = body.find((x) => x._key === l).value.flatMap((b) => b.children ?? []).filter((s) => s.text?.includes(from));
  if (spans.length !== 1) throw new Error(`${l}: ${spans.length} matches`);
  spans[0].text = spans[0].text.replace(from, to);
  console.log(l, to);
}
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [ID], 'before-7-day-essay-flight-out');
await c.patch(ID).ifRevisionId(d._rev).set({ body }).commit();
console.log('APPLIED');
