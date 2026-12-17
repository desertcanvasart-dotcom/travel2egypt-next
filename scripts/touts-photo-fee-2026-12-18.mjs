// Owner, 18 Dec 2026: the touts article follows the Tipping Honestly guide: 20 to 50 EGP
// for someone who poses in your photo (it said "the standard 50 EGP photo fee").
// Dry run by default; --apply writes after a snapshot in migration/rollback/.
import 'dotenv/config';
import { writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';

const ID = 'wp-page-60950';
const EDITS = [
  ['en', '00000000004d', 'the standard 50 EGP photo fee', 'the 20 to 50 EGP photo fee'],
  ['es', '000000000055', 'los 50 EGP estándar de la foto', 'los 20 a 50 EGP de la foto'],
  ['ja', '00000000007a', '標準的な50EGPの写真料金', '20〜50EGPの写真料金'],
];
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, perspective: 'raw', token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const doc = await client.getDocument(ID);
if (await client.getDocument(`drafts.${ID}`)) throw new Error('draft exists');
const body = structuredClone(doc.body);
for (const [lang, key, from, to] of EDITS) {
  const span = body.find((b) => b._key === lang).value.find((b) => b._key === key).children.find((s) => s.text?.includes(from));
  if (!span || span.text.split(from).length !== 2) throw new Error(`${lang}: text not found once`);
  span.text = span.text.replace(from, to);
  console.log(`[${lang}] ${from} -> ${to}`);
}
if (!process.argv.includes('--apply')) { console.log('Dry run. Add --apply to write.'); process.exit(0); }
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
writeFileSync(`/Users/islamhussein/t2e/migration/rollback/touts-photo-fee.before.${stamp}.json`, JSON.stringify(doc, null, 2));
await client.patch(ID).ifRevisionId(doc._rev).set({ body }).commit();
console.log('Applied. Snapshot:', stamp);
