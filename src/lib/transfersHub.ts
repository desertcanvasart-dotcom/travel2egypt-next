/**
 * Private transfers comparison page (audit, 14 Dec 2026): which product sits
 * in which table and what kind of transfer it is. EN product slugs. Titles,
 * times and prices come from the products themselves.
 */
export type Kind = 'direct' | 'sightseeing' | 'airport' | 'day';

export const TRANSFER_GROUPS: Array<{ key: 'routes' | 'airports' | 'day'; rows: Array<{ slug: string; kind: Kind }> }> = [
  {
    key: 'routes',
    rows: [
      { slug: 'private-tour-transfer-from-luxor-to-aswan-by-bus', kind: 'direct' },
      { slug: 'private-tour-transfer-from-aswan-to-luxor-by-bus', kind: 'sightseeing' },
      { slug: 'private-tour-transfer-from-luxor-to-hurghada-by-bus', kind: 'direct' },
      { slug: 'private-tour-transfer-from-hurghada-to-luxor', kind: 'direct' },
      { slug: 'private-tour-transfer-from-luxor-to-marsa-alam-by-car', kind: 'direct' },
    ],
  },
  {
    key: 'airports',
    rows: [
      { slug: 'transfer-from-cairo-airport-to-hotel', kind: 'airport' },
      { slug: 'gateway-to-the-past-luxor-airport-transfer', kind: 'airport' },
      { slug: 'aswan-airport-transfer', kind: 'airport' },
      { slug: 'hurghada-airport-transfer', kind: 'airport' },
      { slug: 'sharm-el-sheikh-airport-transfer', kind: 'airport' },
    ],
  },
  {
    key: 'day',
    rows: [
      { slug: 'cairo-private-car-and-guide', kind: 'day' },
      { slug: 'luxor-private-car-and-guide', kind: 'day' },
      { slug: 'aswan-private-car-and-guide', kind: 'day' },
    ],
  },
];

export const TRANSFERS_HUB_PATH = '/egypt-private-transfers';

/** True for a product listed on the transfers page (by EN slug). */
export const isTransferHubProduct = (enSlug?: string | null): boolean =>
  Boolean(enSlug) && TRANSFER_GROUPS.some((g) => g.rows.some((r) => r.slug === enSlug));
