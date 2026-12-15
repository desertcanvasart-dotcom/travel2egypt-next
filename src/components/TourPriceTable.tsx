import { useTranslations } from 'next-intl';

import { SalePrice } from '@/components/sales/SalePrice';
import { Link } from '@/i18n/navigation';
import { priceRows, type Band } from '@/lib/pricing/travellers';

/**
 * A trip's live price per person at a few group sizes, inside an article
 * (`tourPriceTable` block). Same bands and currency as the trip's own page.
 * Sizes with no price are left out; with none left, only the trip link shows.
 */
export function TourPriceTable({
  tour,
  adults,
}: {
  tour?: { title?: string | null; slug?: string | null; groupBands?: Band[] | null } | null;
  adults?: number[] | null;
}) {
  const t = useTranslations('productPanel');
  if (!tour?.slug || !tour.title) return null;
  const rows = priceRows(tour.groupBands, adults);
  return (
    <div className="my-7 border-y border-rule py-4 font-sans">
      <p className="m-0">
        <Link href={`/${tour.slug}`}>{tour.title}</Link>
      </p>
      {rows.length > 0 && (
        <table className="mt-3 w-full border-collapse text-base">
          <caption className="pb-2 text-left text-sm text-night-soft">{t('priceCalcBandsTitle')}</caption>
          <tbody>
            {rows.map((r) => (
              <tr key={r.adults} className="border-t border-rule">
                <th scope="row" className="py-2 text-left font-normal">
                  {t('priceCalcBand', { n: r.adults })}
                </th>
                <td className="py-2 text-right font-semibold">
                  <SalePrice slug={tour.slug} eur={r.perPerson} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
