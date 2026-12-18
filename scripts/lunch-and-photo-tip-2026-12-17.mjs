// Owner, 17 Dec 2026:
//  1. Lunch is included on the Dendera and Abydos group day from Hurghada.
//  2. The usual tip for someone who takes your photo is 50 EGP (the tipping article said 10 to 20).
// Dry run by default; --apply writes, after a snapshot in migration/rollback/.
import 'dotenv/config';
import { writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';

const APPLY = process.argv.includes('--apply');
const ROLLBACK = '/Users/islamhussein/t2e/migration/rollback';
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, perspective: 'raw', token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const TOUR = 'tour.dendera-and-abydos-temple-day-tour-from-hurghada';
const TIPS = 'wp-page-60933';
const SOURCE = 'Owner, 17 Dec 2026: lunch is included on this tour.';

const LUNCH = {
  en: {
    included: 'Lunch at a local restaurant', after: 'rs06in4-en',
    title: 'Lunch (included)', text: 'On the way north, the group stops for lunch at a local restaurant.',
    panel: 'included, at a local restaurant between the two temples',
    was: 'Lunch isn’t included; bring some cash for the stop, and a snack for the road.',
    know: 'Lunch comes between the two temples; bring a snack for the road.',
  },
  es: {
    included: 'Almuerzo en un restaurante local', after: 'rs06in4-es',
    title: 'Almuerzo (incluido)', text: 'De camino al norte, el grupo para a almorzar en un restaurante local.',
    panel: 'incluido, en un restaurante local entre los dos templos',
    was: 'El almuerzo no está incluido; lleva algo de efectivo para la parada, y algo de picar para el camino.',
    know: 'El almuerzo es entre los dos templos; lleva algo de picar para el camino.',
  },
  ja: {
    included: '地元のレストランでの昼食', after: 'rs06in4-ja',
    title: '昼食（料金に含まれます）', text: '北へ向かう途中、地元のレストランで昼食をとります。',
    panel: '含まれます。2つの神殿の間に、地元のレストランで',
    was: '昼食は含まれません。立ち寄り先のために現金を少し、車中用に軽食をお持ちください。',
    know: '昼食は2つの神殿の間にとります。車中用に軽食をお持ちください。',
  },
};

// [language, block, from, to]
const TIP_TEXT = [
  ['en', '000000000045', 'usually expects 10 to 20 EGP. A shoe-minder', 'usually expects 50 EGP. A shoe-minder'],
  ['en', '000000000045', 'A monument guard who shows you a special spot or takes a photograph for you expects 10 to 20 EGP.', 'A monument guard who shows you a special spot expects 10 to 20 EGP, or 50 EGP for taking your photograph.'],
  ['es', '00000000004f', 'suele esperar de 10 a 20 EGP. El encargado', 'suele esperar 50 EGP. El encargado'],
  ['es', '00000000004f', 'Un guarda de monumento que te muestra un lugar especial o te hace una fotografía espera de 10 a 20 EGP.', 'Un guarda de monumento que te muestra un lugar especial espera de 10 a 20 EGP, o 50 EGP si te hace una fotografía.'],
  ['ja', '00000000008a', '10〜20 EGP · 特別な場所を見せてくれたり、写真を撮ってくれた場合。', '10〜20 EGP · 特別な場所を見せてくれた場合。写真を撮ってくれた場合は50 EGP。'],
  ['ja', '000000000096', '写真撮影を手伝ってくれた人 · 10〜20 EGP', '写真撮影を手伝ってくれた人 · 50 EGP'],
];

const must = (ok, msg) => { if (!ok) throw new Error(msg); };
const tour = await client.getDocument(TOUR);
const tips = await client.getDocument(TIPS);
must(tour && tips, 'missing document');
must(!(await client.getDocument(`drafts.${TOUR}`)) && !(await client.getDocument(`drafts.${TIPS}`)), 'a draft exists');

const next = structuredClone(tour);
for (const [lang, c] of Object.entries(LUNCH)) {
  const ex = next.exclusions.findIndex((r) => r._key === `rs06ex1-${lang}`);
  must(ex >= 0, `${lang}: exclusion row gone`);
  next.exclusions.splice(ex, 1);
  const at = next.inclusions.findIndex((r) => r._key === c.after);
  must(at >= 0, `${lang}: inclusion anchor gone`);
  next.inclusions.splice(at + 1, 0, { _key: `rs06in6-${lang}`, _type: 'productFact', lang, needsReview: false, source: SOURCE, text: c.included });
  const stop = next.dayTimeline.find((p) => p._key === `rs06-${lang}-2`).stops.find((s) => s._key === 's2-1');
  Object.assign(stop, { title: c.title, text: c.text });
  const intro = next.dayTourIntro.find((i) => i._key === `dti-${lang}`);
  intro.panelRows.find((r) => r._key === 'pr3').text = c.panel;
  must(intro.worthKnowing[1] === c.was, `${lang}: worth-knowing line changed`);
  intro.worthKnowing[1] = c.know;
}

const body = structuredClone(tips.body);
for (const [lang, key, from, to] of TIP_TEXT) {
  const span = body.find((b) => b._key === lang).value.find((b) => b._key === key).children.find((s) => s.text?.includes(from));
  must(span && span.text.split(from).length === 2, `${lang} ${key}: text not found once`);
  span.text = span.text.replace(from, to);
  console.log(`[${lang}] - ${from}\n     + ${to}`);
}
for (const [lang, c] of Object.entries(LUNCH)) console.log(lang, c);

if (!APPLY) { console.log('\nDry run. Add --apply to write.'); process.exit(0); }
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
writeFileSync(`${ROLLBACK}/lunch-and-photo-tip.before.${stamp}.json`, JSON.stringify([tour, tips], null, 2));
const { inclusions, exclusions, dayTimeline, dayTourIntro } = next;
await client.transaction()
  .patch(TOUR, (p) => p.ifRevisionId(tour._rev).set({ inclusions, exclusions, dayTimeline, dayTourIntro }))
  .patch(TIPS, (p) => p.ifRevisionId(tips._rev).set({ body }))
  .commit();
console.log('Applied. Snapshot:', stamp);
