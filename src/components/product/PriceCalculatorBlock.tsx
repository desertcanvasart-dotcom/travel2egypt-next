import { getTranslations } from 'next-intl/server';

import type { Locale } from '@/i18n/routing';
import { SalePrice } from '@/components/sales/SalePrice';
import { MAX_ADULTS, sharedRoomsOnly } from '@/lib/pricing/travellers';
import type { TourPricing } from '@/lib/autoura/tourPricing';
import { PriceCalculator } from './PriceCalculator';

/**
 * Server wrapper for the price calculator: renders the per-person band table
 * (adults 1–8) on the server so the prices are in the page HTML, then hands
 * the bands and the peak calendar to the client calculator. Rendered only when
 * getTourPricing() returned data (flag on, private, per person, feed available).
 */
export async function PriceCalculatorBlock({
  locale,
  pricing,
  kind,
  slug,
  title,
  durationDays,
}: {
  locale: Locale;
  pricing: TourPricing;
  kind: 'day' | 'multi';
  slug: string;
  title: string;
  durationDays: number | null;
}) {
  const t = await getTranslations({ locale, namespace: 'productPanel' });
  const rows = pricing.bands
    .filter((b) => b.minPax <= MAX_ADULTS)
    .map((b) => ({ min: b.minPax, max: Math.min(b.maxPax, MAX_ADULTS), perPerson: b.perPerson }));
  const bandTable = (
    <div className="pdp-calc__bands">
      <p className="pdp-calc__sub">{t('priceCalcBandsTitle')}</p>
      <ul className="pdp-tiers">
        {rows.map((r) => (
          <li key={r.min}>
            <span>{r.min === r.max ? t('priceCalcBand', { n: r.min }) : t('priceCalcBandRange', { min: r.min, max: r.max })}</span>
            <span>
              <SalePrice slug={slug} eur={r.perPerson} />
            </span>
          </li>
        ))}
        {sharedRoomsOnly(pricing.bands) && (
          <li>
            <span>{t('priceCalcOddRow')}</span>
            <span>{t('priceCalcOddValue')}</span>
          </li>
        )}
      </ul>
    </div>
  );
  return (
    <PriceCalculator
      locale={locale}
      kind={kind}
      slug={slug}
      title={title}
      durationDays={durationDays}
      bands={pricing.bands}
      seasons={pricing.seasons}
      peakNote={pricing.peakNote}
      bandTable={bandTable}
    />
  );
}
