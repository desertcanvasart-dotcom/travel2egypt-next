import { NextResponse } from 'next/server';

import { routing } from '@/i18n/routing';
import { siteSales } from '@/lib/sales/server';

/**
 * GET /api/sales/<locale>: the sales on now for this language's tour pages
 * (src/lib/sales/server.ts). Read by the browser once per visit, so the pages
 * themselves stay cached for a day and a sale still starts and ends on time.
 * Built at most every 5 minutes; [] when there is no sale or anything fails.
 */
export const revalidate = 300;
export const dynamic = 'force-static';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!(routing.locales as readonly string[]).includes(locale)) return NextResponse.json({ sales: [] }, { status: 404 });
  return NextResponse.json({ sales: await siteSales(locale) });
}
