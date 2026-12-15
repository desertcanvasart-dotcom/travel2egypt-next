/**
 * Render-time identification of the legacy price-bullet region on the
 * ticket-price pages, so the page can suppress it and render PriceManifest
 * in its place. NOTHING is written to Sanity — an unverified page (no
 * priceData entry) simply never calls this and renders byte-identical.
 *
 * The region = bullet blocks matching the flattened WP table rows:
 *   header:  "<Name> Governorate · Adult · Student · Open · Last Close"
 *   row:     "<site> · EGP<n> · EGP<n> · <time> · <time>"
 * (same detection family as the Phase-1 extractor). The cross-link bullets
 * ("Price Table for Attractions in …") deliberately do NOT match. Blocks
 * between matched bullets that don't match (images, prose) are preserved
 * in `after`.
 */

interface Span {
  text?: string;
}
export interface PtBlock {
  _type: string;
  listItem?: string;
  children?: Span[];
  [k: string]: unknown;
}

const PRICE = /EGP\s?[\d,.]+|[\d,.]+\s?(EGP|€)|free/i;
const HEADER_WORDS = /adult|adlto|大人/i;

function blockText(b: PtBlock): string {
  return (b.children ?? []).map((c) => c.text ?? '').join('').trim();
}

// A table row: a bullet cut into at least four cells by " · ", with a price in
// one of them or the column headings (EN, ES and JA).
function isPriceBullet(b: PtBlock): boolean {
  if (b._type !== 'block' || b.listItem !== 'bullet') return false;
  const cells = blockText(b).split('·');
  return cells.length >= 4 && cells.slice(1).some((c) => PRICE.test(c) || HEADER_WORDS.test(c));
}

export function splitPriceRegion(blocks: PtBlock[]): {
  found: boolean;
  before: PtBlock[];
  after: PtBlock[];
} {
  const matched = blocks.map(isPriceBullet);
  const first = matched.indexOf(true);
  if (first < 0) return { found: false, before: blocks, after: [] };
  return {
    found: true,
    before: blocks.slice(0, first),
    after: blocks.slice(first).filter((_, i) => !matched[first + i]),
  };
}
