'use client';

import type { Band } from '@/lib/pricing/travellers';

/**
 * Group-size prices of the tour page being viewed (owner, 1 Dec 2026). The enquiry dialog lives in the layout,
 * outside the page, and opens from several buttons (hero, panel, mid-page, sticky bar, calculator); the page
 * registers its bands here once so the form can price whatever number of adults is chosen, whichever button
 * opened it. Keyed by the tour slug the buttons pass as prefill.tourSlug.
 */
const registry = new Map<string, Band[]>();

export function tourBandsFor(slug: string | null | undefined): Band[] | null {
  return slug ? registry.get(slug) ?? null : null;
}

export function RegisterTourBands({ slug, bands }: { slug: string; bands: Band[] }) {
  registry.set(slug, bands);
  return null;
}
