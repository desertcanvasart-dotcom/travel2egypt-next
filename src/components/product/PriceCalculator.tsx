'use client';

import { useId, useMemo, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { track } from '@/lib/analytics';
import { convertPriceExact, formatConverted } from '@/lib/currency';
import { useCurrency } from '@/lib/currency-context';
import { useLead } from '@/components/leads/LeadProvider';
import type { LeadPrefill } from '@/components/leads/LeadForm';
import { CHILD_SHARE, MAX_ADULTS, quote, seasonFor, type Band, type Season } from '@/lib/pricing/travellers';
import { useSales } from '@/components/sales/SaleProvider';
import { SaleNote } from '@/components/sales/SalePrice';
import { bestSale, coversDate } from '@/lib/sales/rules';

/**
 * Price calculator (2026-11-29, ships off — see src/lib/autoura/tourPricing.ts).
 * Steppers for adults (1–8, then "9+" = ask us), children 2–11 and infants
 * under 2, an optional travel date (peak seasons from Autoura), the per-person
 * and total lines, and "Get my exact price", which opens the existing enquiry
 * dialog pre-filled with the numbers and the date. The band table is rendered
 * on the server (children) so the prices are in the HTML.
 */

// The enquiry form lists 0–6 children; the calculator stays inside it.
const MAX_CHILDREN = 6;
const MAX_INFANTS = 4;

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  display,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  display?: string;
  onChange: (n: number) => void;
}) {
  const t = useTranslations('productPanel');
  const id = useId();
  return (
    <div className="pdp-calc__step">
      <span className="pdp-calc__lbl" id={id}>
        {label}
        <small>{hint}</small>
      </span>
      <span className="pdp-calc__ctl" role="group" aria-labelledby={id}>
        <button type="button" aria-label={t('priceCalcFewer', { label })} disabled={value <= min} onClick={() => onChange(value - 1)}>
          −
        </button>
        <output aria-live="polite">{display ?? value}</output>
        <button type="button" aria-label={t('priceCalcMore', { label })} disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </button>
      </span>
    </div>
  );
}

export function PriceCalculator({
  locale,
  kind,
  slug,
  title,
  durationDays,
  bands,
  seasons,
  peakNote,
  bandTable,
}: {
  locale: string;
  kind: 'day' | 'multi';
  slug: string;
  title: string;
  durationDays: number | null;
  bands: Band[];
  seasons: Season[];
  peakNote: boolean;
  bandTable: ReactNode;
}) {
  const t = useTranslations('productPanel');
  const ts = useTranslations('sales');
  const { salesFor } = useSales();
  const { open } = useLead();
  const { currency, rates } = useCurrency();
  const headingId = useId();
  const dateId = useId();
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  // Owner, 30 Nov 2026: day tours — under 6 free, 6–11 half price; packages — under 2 free (+ flight), 2–11 half.
  const isDay = kind !== 'multi';
  const [date, setDate] = useState('');

  const season = useMemo(() => seasonFor(seasons, date), [seasons, date]);
  const regular = quote({ bands, adults, children, infants, upliftPercent: season?.upliftPercent ?? 0 });
  // A sale (stage 2): never on a peak-season date, only for its travel dates; children pay half the sale price.
  const sales = salesFor(slug);
  const saleBlocked = sales.length === 0 ? null : season ? 'peak' : date && !sales.some((s) => coversDate(s, date)) ? 'outside' : null;
  const onSale =
    !saleBlocked && regular.adultPerPerson !== null ? bestSale(regular.adultPerPerson, sales.filter((s) => coversDate(s, date))) : null;
  const q = onSale
    ? (() => {
        const adultPerPerson = onSale.now;
        const childPerPerson = Math.round(adultPerPerson * CHILD_SHARE * 100) / 100;
        return { ...regular, adultPerPerson, childPerPerson, total: Math.round((adultPerPerson * adults + childPerPerson * children) * 100) / 100 };
      })()
    : regular;
  const regularAdultC = onSale && regular.adultPerPerson !== null ? convertPriceExact(regular.adultPerPerson, currency, rates) : null;
  // Display in the visitor's currency to the whole unit (owner, 1 Dec), then multiply, so the lines add up. Rounding
  // to $10 first made 7 travellers look cheaper than 6.
  const adultC = q.adultPerPerson !== null ? convertPriceExact(q.adultPerPerson, currency, rates) : null;
  const childC = q.childPerPerson !== null ? convertPriceExact(q.childPerPerson, currency, rates) : null;
  const totalC = adultC !== null && childC !== null ? adultC * adults + childC * children : null;
  const fmt = (n: number) => formatConverted(n, currency, locale);

  const sep = locale === 'ja' ? '' : ' ';
  const dateText = date ? t('priceCalcNotesDate', { date }) : '';

  function onCta() {
    const notes = q.overMax
      ? t(isDay ? 'priceCalcNotesAskDay' : 'priceCalcNotesAsk', { adults: adults > MAX_ADULTS ? `${MAX_ADULTS + 1}+` : adults, children, infants, date: dateText })
      : t(isDay ? 'priceCalcNotesDay' : 'priceCalcNotes', { adults, children, infants, date: dateText, total: totalC !== null ? fmt(totalC) : '' });
    const base: LeadPrefill =
      kind === 'day'
        ? {
            kind: 'day_tour',
            tourSlug: slug,
            tourTitle: title,
            priceFromEur: q.adultPerPerson,
            ...(date ? { startDate: date } : {}),
          }
        : { kind: 'trip', tourSlug: slug, tourTitle: title, durationDays, ...(date ? { travelMonth: date.slice(0, 7) } : {}) };
    track('form_open', { location: 'product_price_form', tour: slug });
    open({ source: 'product_panel', ...base, adults: Math.min(adults, MAX_ADULTS + 1), children, notes });
  }

  return (
    <section className="pdp-calc" aria-labelledby={headingId}>
      <h2 id={headingId} className="pdp-calc__h">
        {t('priceCalcTitle')}
      </h2>
      {bandTable}
      <div className="pdp-calc__form" aria-label={t('priceCalcLabel')}>
        <Stepper
          label={t('priceCalcAdults')}
          hint={t('priceCalcAdultsHint')}
          value={adults}
          min={1}
          max={MAX_ADULTS + 1}
          display={adults > MAX_ADULTS ? `${MAX_ADULTS}+` : undefined}
          onChange={setAdults}
        />
        <Stepper label={t('priceCalcChildren')} hint={t(isDay ? 'priceCalcChildrenHintDay' : 'priceCalcChildrenHint')} value={children} min={0} max={MAX_CHILDREN} onChange={setChildren} />
        <Stepper label={t(isDay ? 'priceCalcInfantsDay' : 'priceCalcInfants')} hint={t(isDay ? 'priceCalcInfantsHintDay' : 'priceCalcInfantsHint')} value={infants} min={0} max={MAX_INFANTS} onChange={setInfants} />
        <div className="pdp-calc__step pdp-calc__date">
          <label className="pdp-calc__lbl" htmlFor={dateId}>
            {t('priceCalcDate')}
            <small>{t('priceCalcDateHint')}</small>
          </label>
          <input id={dateId} type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <div className="pdp-calc__out" aria-live="polite">
        {q.overMax || adultC === null ? (
          <p className="pdp-calc__ask">
            {/* 1, 3, 5 or 7 on a package: someone has a room alone, priced on request. */}
            <strong>{t(adults > MAX_ADULTS ? 'priceCalcAskUs' : 'priceCalcOddTitle')}</strong>
            <span>{t(adults > MAX_ADULTS ? 'priceCalcAskUsBody' : 'priceCalcOddBody')}</span>
          </p>
        ) : (
          <dl className="pdp-calc__lines">
            <div>
              <dt>{t('priceCalcPerAdult')}</dt>
              <dd>
                {regularAdultC !== null && regularAdultC !== adultC && (
                  <>
                    <s className="sale-was">{fmt(regularAdultC)}</s>{' '}
                  </>
                )}
                <span className={onSale ? 'sale-now' : undefined}>{fmt(adultC)}</span>
              </dd>
            </div>
            {children > 0 && childC !== null && (
              <div>
                <dt>{t(isDay ? 'priceCalcPerChildDay' : 'priceCalcPerChild')}</dt>
                <dd>{fmt(childC)}</dd>
              </div>
            )}
            <div className="pdp-calc__total">
              <dt>{t('priceCalcTotal')}</dt>
              <dd>{totalC !== null ? fmt(totalC) : ''}</dd>
            </div>
          </dl>
        )}
        {onSale && <SaleNote slug={slug} eur={regular.adultPerPerson} />}
        {saleBlocked && <p className="pdp-calc__note">{ts(saleBlocked === 'peak' ? 'calcPeak' : 'calcOutside')}</p>}
        {season ? (
          <p className="pdp-calc__peak">{t('priceCalcPeak', { pct: season.upliftPercent })}</p>
        ) : peakNote && seasons.length === 0 ? (
          // No peak calendar yet: say which dates cost more rather than asking for a date that changes nothing.
          <p className="pdp-calc__note">{t('priceCalcPeakNoCalendar')}</p>
        ) : peakNote && !date ? (
          // No date yet: never imply a date is off-peak.
          <p className="pdp-calc__note">{t('priceCalcPeakMaybe')}</p>
        ) : null}
        {!isDay && <p className="pdp-calc__note">{t('priceCalcWinter')}</p>}
        {children > 0 && <p className="pdp-calc__note">{t(isDay ? 'priceCalcChildRuleDay' : 'priceCalcChildRule')}</p>}
        {infants > 0 && <p className="pdp-calc__note">{kind === 'multi' ? t('priceCalcInfantFlight') : t('priceCalcInfantFreeDay')}</p>}
        {adults <= MAX_ADULTS && !q.overMax && (
          <p className="pdp-calc__note pdp-calc__nine">
            <button type="button" className="pdp-link" onClick={() => setAdults(MAX_ADULTS + 1)}>
              {t('priceCalcAskUs')}
              {sep}→
            </button>
          </p>
        )}
      </div>

      <button type="button" className="pdp-btn pdp-btn--primary pdp-calc__cta" onClick={onCta}>
        {t('priceCalcCta')}
      </button>
    </section>
  );
}
