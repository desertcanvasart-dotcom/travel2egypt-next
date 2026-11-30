/**
 * Owner, 30 Nov 2026: "Apply the new rule to the dinner cruise too" — children under 6 free, 6–11 half price
 * (was: 5 to 11 pay 50%). Panel row and the Worth-knowing line, EN/ES/JA. The locked copy lives on the
 * feat/cairo-dinner-cruise branch (PR #300) and is updated there in the same way.
 *   node --env-file=<.env> scripts/day-tour-format/dinner-cruise-children-2026-11-30.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';
const ID = 'tour.cairo-dinner-cruise-with-belly-dancing-show';
const ROW = {
  en: ['Children', 'under 6 free · 6 to 11: 50% off the adult price'],
  es: ['Niños', 'menores de 6 años, gratis · de 6 a 11 años, 50 % de descuento sobre el precio de adulto'],
  ja: ['お子様', '6歳未満は無料・6〜11歳は大人料金の50％割引'],
};
const WK = {
  'Children are welcome. From 5 to 11, they pay 50% of the adult price.': 'Children are welcome. Under 6 they go free; from 6 to 11 they pay 50% of the adult price.',
  'Los niños son bienvenidos. De 5 a 11 años, pagan el 50 % del precio de adulto.': 'Los niños son bienvenidos. Los menores de 6 años van gratis; de 6 a 11 años pagan el 50 % del precio de adulto.',
  'お子様も歓迎します。5〜11歳のお子様は、大人料金の50％です。': 'お子様も歓迎します。6歳未満のお子様は無料、6〜11歳のお子様は大人料金の50％です。',
};
const OLD_LABEL = { en: 'Children aged 5 to 11', es: 'Niños de 5 a 11 años', ja: '5〜11歳のお子様' };
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const d = await c.getDocument(ID);
let n = 0;
const intro = d.dayTourIntro.map((it) => ({
  ...it,
  panelRows: (it.panelRows ?? []).map((r) => (r.label === OLD_LABEL[it.lang] ? (n++, { ...r, label: ROW[it.lang][0], text: ROW[it.lang][1] }) : r)),
  worthKnowing: (it.worthKnowing ?? []).map((w) => (WK[w] ? (n++, WK[w]) : w)),
}));
console.log(`${n} strings changed (expected 6)`);
if (n !== 6) throw new Error('unexpected count');
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
await writeRollback(c, [ID], 'before-dinner-cruise-children');
await c.patch(ID).set({ dayTourIntro: intro }).commit();
console.log('APPLIED');
