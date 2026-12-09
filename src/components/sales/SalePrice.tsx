'use client';

import { useLocale, useTranslations } from 'next-intl';

import { Price } from '@/components/Price';
import { COUNTDOWN_DAYS, daysLeft, type SiteSale } from '@/lib/sales/rules';
import { useSaleOn, useSales } from './SaleProvider';
import '@/styles/sales.css';

/**
 * A tour price with its sale (stage 2): the regular price crossed out, then
 * the sale price. Without a sale on this tour it is exactly <Price>.
 */
export function SalePrice({ slug, eur, unit }: { slug: string | null | undefined; eur: number | null | undefined; unit?: string }) {
  const t = useTranslations('sales');
  const on = useSaleOn(slug, eur);
  if (!on) return <Price eur={eur} unit={unit} />;
  return (
    <span className="sale-price">
      <s className="sale-was">
        <span className="sale-sr">{t('was')} </span>
        <Price eur={eur} />
      </s>{' '}
      <span className="sale-now">
        <span className="sale-sr">{t('now')} </span>
        <Price eur={on.now} unit={unit} />
      </span>
    </span>
  );
}

/** "15% off" or "€30 off", beside a sale price. Nothing without a sale. */
export function SaleBadge({ slug, eur, className = '' }: { slug: string | null | undefined; eur: number | null | undefined; className?: string }) {
  const on = useSaleOn(slug, eur);
  return on ? <SaleTag sale={on.sale} className={className} /> : null;
}

export function SaleTag({ sale, className = '' }: { sale: SiteSale; className?: string }) {
  const t = useTranslations('sales');
  return (
    <span className={`sale-badge ${className}`.trim()}>
      {sale.kind === 'percent' ? t('badgePercent', { pct: sale.value }) : t.rich('badgeAmount', { amount: () => <Price eur={sale.value} /> })}
    </span>
  );
}

export function longDay(day: string, locale: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(locale === 'ja' ? 'ja-JP' : locale === 'es' ? 'es-ES' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** What the sale is, until when, for which trips; a countdown only in its last days. */
export function SaleNote({ slug, eur, className = '' }: { slug: string | null | undefined; eur: number | null | undefined; className?: string }) {
  const t = useTranslations('sales');
  const locale = useLocale();
  const { now } = useSales();
  const on = useSaleOn(slug, eur);
  if (!on) return null;
  const { sale } = on;
  const left = daysLeft(sale, now);
  const travel =
    sale.travelFrom && sale.travelTo
      ? t('travelBetween', { from: longDay(sale.travelFrom, locale), to: longDay(sale.travelTo, locale) })
      : sale.travelFrom
        ? t('travelFrom', { from: longDay(sale.travelFrom, locale) })
        : sale.travelTo
          ? t('travelTo', { to: longDay(sale.travelTo, locale) })
          : '';
  const sep = locale === 'ja' ? '' : ' ';
  return (
    <p className={`sale-note ${className}`.trim()}>
      <SaleTag sale={sale} />
      {sep}
      <strong>{t('endsOn', { name: sale.name, date: longDay(sale.endsOn, locale) })}</strong>
      {left <= 1 ? `${sep}${t('lastDay')}` : left <= COUNTDOWN_DAYS ? `${sep}${t('endsIn', { days: left })}` : ''}
      {travel && `${sep}${travel}`}
      {`${sep}${t('notPeak')}`}
    </p>
  );
}
