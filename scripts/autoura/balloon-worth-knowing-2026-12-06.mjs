// Balloon page priced on the after-sunrise flight (owner, 6 Dec 2026): say so in the first "Worth knowing" line, EN/ES/JA.
// No figure in page text (owner rule: prices live only on the price card). --apply writes; rollback written first.
import fs from 'node:fs';
import { createClient } from '@sanity/client';
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN, useCdn: false });
const ID = 'wp-page-133463';
const NEW = {
  en: ['The sunrise and after-sunrise flights have different prices; you choose one when you book.',
       'The price shown is for the after-sunrise flight; the sunrise flight costs a little more. You choose one when you book.'],
  es: ['El vuelo al amanecer y el vuelo después del amanecer tienen precios distintos; eliges uno al reservar.',
       'El precio indicado es el del vuelo después del amanecer; el vuelo al amanecer cuesta algo más. Eliges uno al reservar.'],
  ja: ['日の出フライトと日の出後フライトは料金が異なります。ご予約時にどちらかをお選びください。',
       '表示料金は日の出後フライトのものです。日の出フライトは少し高くなります。ご予約時にどちらかをお選びください。'],
};
const doc = await c.fetch('*[_id == $id][0]{dayTourIntro}', { id: ID });
const set = {};
for (const [l, [from, to]] of Object.entries(NEW)) {
  const cur = doc.dayTourIntro.find((d) => d._key === `dti-${l}`)?.worthKnowing?.[0];
  if (cur !== from) throw new Error(`${l}: line is not what was read on 6 Dec: ${cur}`);
  set[`dayTourIntro[_key=="dti-${l}"].worthKnowing[0]`] = to;
}
console.log(set);
if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
const rb = `migration/rollback/${ID}.before-balloon-worth-knowing.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
fs.writeFileSync(rb, JSON.stringify({ _id: ID, set: Object.fromEntries(Object.entries(NEW).map(([l, [f]]) => [`dayTourIntro[_key=="dti-${l}"].worthKnowing[0]`, f])) }, null, 1));
await c.patch(ID).set(set).commit();
console.log('APPLIED; rollback', rb);
