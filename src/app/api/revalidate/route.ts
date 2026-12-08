import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { parseBody } from 'next-sanity/webhook';

import { targetsFor, type PublishedDoc } from '@/lib/revalidate-targets';
import { expireSharedFetch } from '@/sanity/lib/sharedFetch';

/**
 * POST /api/revalidate: Sanity calls this when a document is published, changed
 * or deleted, so the site shows it on the next visit. Signed with
 * SANITY_REVALIDATE_SECRET; unsigned or wrongly signed calls are refused.
 * Set-up and the webhook's projection: docs/sanity-publish-webhook.md.
 */
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) return NextResponse.json({ error: 'not configured' }, { status: 503 });
  let doc: PublishedDoc | null;
  try {
    // `true`: wait a moment, so the API CDN already serves the new content.
    const { body, isValidSignature } = await parseBody<PublishedDoc>(req as never, secret, true);
    if (!isValidSignature) return NextResponse.json({ error: 'bad signature' }, { status: 401 });
    doc = body;
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  if (typeof doc?._id !== 'string' || typeof doc._type !== 'string') {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  const t = targetsFor(doc);
  if (t.everything || t.paths.length || t.routes.length) expireSharedFetch();
  if (t.everything) revalidatePath('/(site)/[locale]', 'layout');
  for (const p of t.paths) revalidatePath(p);
  for (const r of t.routes) revalidatePath(r, 'page');
  return NextResponse.json({ ok: true, everything: t.everything, paths: t.paths.length, routes: t.routes.length });
}
