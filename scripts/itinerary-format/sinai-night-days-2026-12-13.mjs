/**
 * Owner, 13 Dec 2026: the Mount Sinai sunrise night tour from Sharm runs only on Sundays, Wednesdays and Fridays.
 * It is an overnight trip (pickup 22:30–23:00), and the monastery is closed on Sundays, so the days are the pickup
 * nights: the monastery visit falls on Monday, Thursday or Saturday morning. Adds one panel row in EN/ES/JA.
 *   node --env-file=.env scripts/itinerary-format/sinai-night-days-2026-12-13.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const ID = 'tour.mount-sinai-and-st-catherine-full-day-tour-from-sharm';
const ROW = {
  en: { label: 'Runs', text: 'Sunday, Wednesday and Friday nights only: pickup that evening, so the monastery visit falls on Monday, Thursday or Saturday morning' },
  es: { label: 'Salidas', text: 'solo las noches de domingo, miércoles y viernes: la recogida es esa noche, así que la visita al monasterio es el lunes, el jueves o el sábado por la mañana' },
  ja: { label: '催行日', text: '日曜・水曜・金曜の夜のみ。その日の夜にお迎えし、修道院の見学は月曜・木曜・土曜の朝になります。' },
};
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const d = await c.getDocument(ID);
if (await c.getDocument(`drafts.${ID}`)) throw new Error('draft exists');
const intro = d.dayTourIntro.map((x) => {
  if (!ROW[x.lang]) return x;
  if (x.panelRows.some((r) => r._key === 'pr-days')) throw new Error(`${x.lang}: row already there`);
  const i = x.panelRows.findIndex((r) => r._key === 'pr1') + 1;
  const rows = [...x.panelRows.slice(0, i), { _key: 'pr-days', _type: 'dayPanelRow', ...ROW[x.lang] }, ...x.panelRows.slice(i)];
  return { ...x, panelRows: rows };
});
for (const x of intro) console.log(x.lang, x.panelRows.map((r) => r.label).join(' | '));
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [ID], 'before-sinai-night-days');
await c.patch(ID).ifRevisionId(d._rev).set({ dayTourIntro: intro }).commit();
console.log('APPLIED');
