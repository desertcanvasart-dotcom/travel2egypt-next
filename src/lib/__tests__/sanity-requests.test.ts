import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { POST } from '../../app/api/revalidate/route';
import { client } from '../../sanity/lib/client';
import { expireSharedFetch, sharedFetch } from '../../sanity/lib/sharedFetch';
import { LISTS, targetsFor } from '../revalidate-targets';

const s = (en: string | null, es: string | null, ja: string | null) => [{ _key: 'en', current: en }, { _key: 'es', current: es }, { _key: 'ja', current: ja }];

async function main() {
  // ── One request per question, however many pages ask ──
  let calls = 0;
  let fail = false;
  let answer = 'first';
  (client as unknown as { fetch: unknown }).fetch = async () => {
    calls++;
    const a = answer;
    await new Promise((r) => setTimeout(r, 5));
    if (fail) throw new Error('402');
    return a;
  };
  fail = true;
  await assert.rejects(sharedFetch('q'), /402/, 'nothing stored: a failure is a failure');
  fail = false;
  calls = 0;
  assert.deepEqual(await Promise.all(Array.from({ length: 50 }, () => sharedFetch('q'))), Array(50).fill('first'));
  await sharedFetch('q');
  assert.equal(calls, 1);
  await sharedFetch('q', { locale: 'es' });
  assert.equal(calls, 2, 'each language is its own question');

  // ── Publishing asks again; a failure keeps the last answer ──
  answer = 'second';
  expireSharedFetch();
  assert.equal(await sharedFetch('q'), 'second');
  fail = true;
  expireSharedFetch();
  assert.equal(await sharedFetch('q'), 'second');
  fail = false;

  // ── A read already under way when something is published is not kept ──
  expireSharedFetch();
  const old = sharedFetch('q');
  answer = 'third';
  expireSharedFetch();
  assert.equal(await sharedFetch('q'), 'third');
  await old;
  assert.equal(await sharedFetch('q'), 'third');

  // ── Which pages refresh ──
  const tour = targetsFor({ _id: 'tour.x', _type: 'tour', before: { slugs: s('old', 'viejo', null) }, after: { slugs: s('new', 'viejo', null) } });
  assert.deepEqual(tour.paths.sort(), ['/en/new', '/en/old', '/es/viejo', '/ja/new', '/ja/old', '/new', '/old']);
  assert.ok(tour.routes.includes('/(site)/[locale]') && tour.routes.includes('/(site)/[locale]/[...rest]'));
  assert.deepEqual(targetsFor({ _id: 'a', _type: 'article', after: { slug: 'hola', language: 'es' } }).paths, ['/es/blog/hola']);
  assert.deepEqual(
    targetsFor({ _id: 'g', _type: 'guideArticle', after: { slugs: s('m', 'mm', 'mj') }, citySlugs: s('siwa-oasis', 'siwa', null) }).paths,
    ['/en/guide/siwa-oasis/m', '/guide/siwa-oasis/m', '/es/guide/siwa/mm', '/ja/guide/siwa-oasis/mj'],
  );
  // A Japanese address is refreshed in its encoded form too: that is how Next stores it.
  const ja = targetsFor({ _id: 'w', _type: 'wikiMonument', after: { slugs: s('karnak', null, 'カルナック神殿') } }).paths;
  assert.ok(ja.includes('/ja/wiki/monuments/%E3%82%AB%E3%83%AB%E3%83%8A%E3%83%83%E3%82%AF%E7%A5%9E%E6%AE%BF'), ja.join(' '));
  assert.equal(new Set(ja).size, ja.length, 'no repeats');
  assert.equal(targetsFor({ _id: 'siteSettings', _type: 'siteSettings' }).everything, true);
  assert.deepEqual(targetsFor({ _id: 'drafts.tour.x', _type: 'tour', after: { slugs: s('d', null, null) } }), { everything: false, paths: [], routes: [] });
  assert.equal(targetsFor({ _id: 'x', _type: 'sanity.imageAsset' }).routes.length, 0);

  // Every listed route is a real page file, so a renamed page cannot silently stop refreshing.
  for (const r of new Set(Object.values(LISTS).flat())) assert.ok(existsSync(`src/app/(site)/[locale]${r}/page.tsx`), `no page at ${r}`);

  // ── Only Sanity's signed calls are accepted ──
  const body = JSON.stringify({ _id: 'drafts.x', _type: 'tour' });
  const t = Date.now();
  const sig = (secret: string) => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('base64url')}`;
  const call = async (signature?: string) =>
    (await POST(new NextRequest('http://x/api/revalidate', { method: 'POST', body, headers: signature ? { 'sanity-webhook-signature': signature } : {} }))).status;
  delete process.env.SANITY_REVALIDATE_SECRET;
  assert.equal(await call(sig('s')), 503, 'off until the secret is set');
  process.env.SANITY_REVALIDATE_SECRET = 's';
  assert.equal(await call(), 401);
  assert.equal(await call(sig('wrong')), 401);
  assert.equal(await call(sig('s')), 200);

  // The settings every page needs go through sharedFetch.
  for (const f of ['src/app/(site)/[locale]/layout.tsx', 'src/lib/nav/navData.ts', 'src/lib/journeys/data.ts', 'src/components/product/ProductPanels.tsx', 'src/lib/accreditations.ts']) {
    assert.ok(!/client\s*\.fetch/.test(readFileSync(f, 'utf8')), `${f} reads Sanity once per page again: use sharedFetch`);
  }
  console.log('sanity-requests: ok');
}
main().catch((e) => { console.error(e); process.exit(1); });
