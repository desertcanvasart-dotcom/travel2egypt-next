/**
 * Entrance fees guide, three corrections (EN/ES/JA):
 *  - Valley of the Queens showed EGP 2,500. The official ticket page (egymonuments.com/details/ValleyOfTheQueens,
 *    read 15 Dec 2026) says EGP 220 adult, EGP 110 student.
 *  - Tomb of Nefertari showed EGP 120. Our West Bank tour page says it is closed at present.
 *  - The English heading still said 2025.
 *
 *   node scripts/entrance-fees-queens-fix.mjs           # dry run: writes nothing
 *   node scripts/entrance-fees-queens-fix.mjs --apply   # only after the owner approves
 */
import 'dotenv/config';
import fs from 'node:fs';
import { createClient } from '@sanity/client';

const APPLY = process.argv.includes('--apply');
const ID = 'wp-page-72256';
// [language, block key, text now, new text]
const EDITS = [
  ['en', '000000000003', 'EGYPT · PLANNING · ENTRANCE FEES 2025', 'EGYPT · PLANNING · ENTRANCE FEES 2026'],
  ['en', '0000000001c1', 'EGP 2,500', 'EGP 220'],
  ['en', '0000000001c3', 'EGP 2,500', 'EGP 110'],
  ['en', '0000000001c7', 'EGP 120', 'Closed'],
  ['en', '0000000001c9', 'EGP 60', 'Closed'],
  ['es', '0000000000bc', 'Valle de las Reinas (entrada) · 2500 EGP · 2500 EGP', 'Valle de las Reinas (entrada) · 220 EGP · 110 EGP'],
  ['es', '0000000000be', 'Tumba de Nefertari · 120 EGP · 60 EGP', 'Tumba de Nefertari · cerrada por ahora'],
  ['ja', '0000000000bc', '王妃の谷（入場） · 2,500 EGP · 2,500 EGP', '王妃の谷（入場） · 220 EGP · 110 EGP'],
  ['ja', '0000000000be', 'ネフェルタリの墓 · 120 EGP · 60 EGP', 'ネフェルタリの墓 · 現在閉鎖中'],
];
const fail = (msg) => { console.error(`STOP: ${msg}`); process.exit(1); };
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN, perspective: 'raw' });
const doc = await client.getDocument(ID);
if (!doc) fail('the guide is missing');
const set = {};
for (const [lang, key, now, next] of EDITS) {
  const block = doc.body.find((l) => l._key === lang)?.value.find((b) => b._key === key);
  if (block?.children?.length !== 1 || block.children[0].text !== now) fail(`${lang} ${key}: expected "${now}", found ${JSON.stringify(block?.children)}`);
  set[`body[_key=="${lang}"].value[_key=="${key}"].children[_key=="${block.children[0]._key}"].text`] = next;
  console.log(`${lang}  ${now}  →  ${next}`);
}
if (!APPLY) { console.log('\nDRY RUN: nothing written.'); process.exit(0); }
const file = `migration/rollback/entrance-fees-queens.before.${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
fs.writeFileSync(file, JSON.stringify(doc, null, 2));
await client.patch(ID).ifRevisionId(doc._rev).set(set).commit();
const after = await client.getDocument(ID);
for (const [lang, key, , next] of EDITS) if (after.body.find((l) => l._key === lang).value.find((b) => b._key === key).children[0].text !== next) fail(`${lang} ${key} reads back differently`);
console.log(`APPLIED and read back. Rollback: ${file}`);
