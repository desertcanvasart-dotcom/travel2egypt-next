// Owner, 18 Dec 2026: add "What we do for our guests" to the touts article (pain-point plan 3.4),
// EN/ES/JA, after the photo-fee paragraph. Copy is read from the locked file, never retyped.
// Dry run by default; --apply writes only when the copy file says LOCKED, after a snapshot.
import 'dotenv/config';
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';

const ID = 'wp-page-60950';
const AFTER = { en: '00000000004d', es: '000000000055', ja: '00000000007a' };
const GOES_WRONG = 'travelTip.when-something-goes-wrong-in-egypt';
const COPY = new URL('../docs/touts-guests-section-copy-2026-12-18.md', import.meta.url);
const NAMES = { en: 'English', es: 'Spanish', ja: 'Japanese' };

const md = readFileSync(COPY, 'utf8');
const locked = /^\*\*Status: LOCKED/m.test(md);
function section(lang) {
  const part = md.split(`## ${NAMES[lang]}`)[1].split('\n## ')[0];
  return [...part.matchAll(/^- \*\*(h2|p):\*\* (.+)$/gm)].map((m) => ({ style: m[1] === 'h2' ? 'h2' : 'normal', text: m[2] }));
}
function block(lang, i, { style, text }) {
  const key = `tg1218-${lang}-${i}`;
  const link = text.match(/^(.*)\[([^\]]+)\]\(when-something-goes-wrong-in-egypt\)(\.?)$/);
  if (!link) return { _key: key, _type: 'block', style, markDefs: [], children: [{ _key: `${key}-s0`, _type: 'span', marks: [], text }] };
  return {
    _key: key, _type: 'block', style,
    markDefs: [{ _key: `${key}-l0`, _type: 'internalLink', reference: { _ref: GOES_WRONG, _type: 'reference' } }],
    children: [
      { _key: `${key}-s0`, _type: 'span', marks: [], text: link[1] },
      { _key: `${key}-s1`, _type: 'span', marks: [`${key}-l0`], text: link[2] },
      ...(link[3] ? [{ _key: `${key}-s2`, _type: 'span', marks: [], text: link[3] }] : []),
    ],
  };
}

const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, perspective: 'raw', token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const doc = await client.getDocument(ID);
if (await client.getDocument(`drafts.${ID}`)) throw new Error('a draft exists; stop');
const body = structuredClone(doc.body);
for (const lang of ['en', 'es', 'ja']) {
  const value = body.find((b) => b._key === lang).value;
  if (value.some((b) => b._key.startsWith('tg1218-'))) throw new Error(`${lang}: section already there`);
  const at = value.findIndex((b) => b._key === AFTER[lang]);
  if (at < 0) throw new Error(`${lang}: anchor paragraph missing`);
  const blocks = section(lang).map((b, i) => block(lang, i, b));
  if (blocks.length !== 3) throw new Error(`${lang}: expected h2 + 2 paragraphs, got ${blocks.length}`);
  value.splice(at + 1, 0, ...blocks);
  console.log(`[${lang}] after ${AFTER[lang]}:`); for (const b of blocks) console.log(`  ${b.style}: ${b.children.map((s) => s.text).join('')}`);
}
if (!process.argv.includes('--apply')) { console.log(`\nDry run (copy ${locked ? 'LOCKED' : 'not locked yet'}). Add --apply to write.`); process.exit(0); }
if (!locked) throw new Error('copy file is not LOCKED; get the owner approval first');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
writeFileSync(`/Users/islamhussein/t2e/migration/rollback/touts-guests-section.before.${stamp}.json`, JSON.stringify(doc, null, 2));
await client.patch(ID).ifRevisionId(doc._rev).set({ body }).commit();
console.log('Applied. Snapshot:', stamp);
