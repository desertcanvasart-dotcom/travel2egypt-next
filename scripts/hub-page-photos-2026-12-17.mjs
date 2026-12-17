// Owner, 17 Dec 2026: main photos for the four new travel-tip pages, from the owner's photo library.
// Dry run by default; --apply uploads, snapshots to migration/rollback/ and writes.
import 'dotenv/config';
import { createReadStream, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';

const APPLY = process.argv.includes('--apply');
const LIB = '/Users/islamhussein/Documents/Image Library Consolidated 2026-07-11';
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, perspective: 'raw', token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });

// `existing`: already uploaded, reused as is. `file`: uploaded under `name`.
const PHOTOS = [
  { id: 'travelTip.choosing-a-guide-or-tour-operator-in-egypt', file: `${LIB}/01_alt-text-images/private-tour-valley-of-kings-temples-day-tour.jpg`, name: 'visitors-hatshepsut-temple-luxor.jpg',
    alt: { en: 'Visitors climbing the ramp to the Temple of Hatshepsut at Luxor, below the cliffs', es: 'Visitantes subiendo la rampa del templo de Hatshepsut en Luxor, al pie de los acantilados', ja: '断崖のふもと、ルクソールのハトシェプスト女王葬祭殿へ続く傾斜路を上る観光客' } },
  { id: 'travelTip.what-a-trip-to-egypt-really-costs', existing: 'a-visit-to-cairos-khan-el-khalili-bazaar.jpg',
    alt: { en: 'Shoppers walking between clothes and souvenir shops in the Khan el-Khalili market, Cairo', es: 'Gente caminando entre tiendas de ropa y recuerdos en el mercado de Khan el-Khalili, El Cairo', ja: 'カイロのハーン・ハリーリ市場、衣料品店や土産物店の間を歩く人々' } },
  { id: 'travelTip.booking-a-nile-cruise-without-surprises', existing: 'lake-nasser-cruises.jpg',
    alt: { en: 'White Nile cruise ships moored side by side at the riverbank', es: 'Cruceros blancos del Nilo amarrados uno junto a otro en la orilla', ja: 'ナイル川の岸に並んで係留された白いクルーズ船' } },
  { id: 'travelTip.when-something-goes-wrong-in-egypt', file: `${LIB}/02_depositphotos-raw/Depositphotos_272597024_XL.jpg`, name: 'saladin-square-cairo.jpg',
    alt: { en: 'Cars driving around Saladin Square in Cairo, with historic mosques behind', es: 'Coches circulando por la plaza de Saladino en El Cairo, con mezquitas históricas al fondo', ja: '車が行き交うカイロのサラディン広場と、背後に立つ歴史あるモスク' } },
];

const before = [];
const plan = [];
for (const p of PHOTOS) {
  const doc = await client.getDocument(p.id);
  if (!doc || doc.heroImage?.asset || (await client.getDocument(`drafts.${p.id}`))) throw new Error(`${p.id}: missing, has a photo, or has a draft`);
  before.push(doc);
  let ref = null;
  if (p.existing) {
    ref = await client.fetch('*[_type=="sanity.imageAsset" && originalFilename==$n && metadata.dimensions.width>=3000][0]._id', { n: p.existing });
    if (!ref) throw new Error(`no asset ${p.existing}`);
  }
  plan.push({ p, doc, ref });
  console.log(p.id, '<-', ref ?? p.file, '\n  ', p.alt.en);
}
if (!APPLY) { console.log('\nDry run. Add --apply to write.'); process.exit(0); }

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
writeFileSync(`/Users/islamhussein/t2e/migration/rollback/hub-page-photos.before.${stamp}.json`, JSON.stringify(before, null, 2));
const tx = client.transaction();
for (const { p, doc, ref } of plan) {
  const _ref = ref ?? (await client.assets.upload('image', createReadStream(p.file), { filename: p.name }))._id;
  const alt = Object.entries(p.alt).map(([_key, value]) => ({ _key, _type: 'object', value }));
  tx.patch(p.id, (x) => x.ifRevisionId(doc._rev).set({ heroImage: { _type: 'localizedImage', asset: { _type: 'reference', _ref }, alt } }));
}
await tx.commit();
console.log('Applied. Snapshot:', stamp);
