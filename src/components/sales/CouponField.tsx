'use client';

import { useId, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import type { CouponAnswer, CouponReason } from '@/lib/sales/coupon-rules';

/**
 * "Have a code?" on the enquiry form (tour sales stage 4). Checks the code
 * with /api/coupon for this tour and the date chosen in the form, and tells
 * the visitor what it gives. The discount is taken off in the quote: the
 * estimate above is not changed. The form sends the code (onChange), and the
 * server checks it again.
 */
const REASON: Record<CouponReason | 'rate_limited', string> = {
  unknown: 'couponUnknown', not_on: 'couponNotOn', tour: 'couponTour', date: 'couponDate', used_up: 'couponUsedUp',
  peak: 'couponPeak', unavailable: 'couponUnavailable', rate_limited: 'couponTooMany',
};

type Check = { phase: 'idle' | 'checking' } | { phase: 'done'; answer: CouponAnswer | { valid: false; reason: 'rate_limited' } };

export function CouponField({ slug, locale, onChange }: { slug?: string; locale: string; onChange: (code: string) => void }) {
  const t = useTranslations('sales');
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [check, setCheck] = useState<Check>({ phase: 'idle' });

  const set = (v: string) => {
    setCode(v);
    setCheck({ phase: 'idle' });
    onChange(v);
  };

  async function apply() {
    if (!code.trim() || check.phase === 'checking') return;
    const form = box.current?.closest('form');
    const date = form?.elements.namedItem('startDate');
    setCheck({ phase: 'checking' });
    try {
      const res = await fetch('/api/coupon', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code, slug, date: date instanceof HTMLInputElement && date.value ? date.value : undefined }),
      });
      if (res.status === 429) return setCheck({ phase: 'done', answer: { valid: false, reason: 'rate_limited' } });
      const answer = (await res.json()) as CouponAnswer;
      setCheck({ phase: 'done', answer: answer && typeof answer.valid === 'boolean' ? answer : { valid: false, reason: 'unavailable' } });
    } catch {
      setCheck({ phase: 'done', answer: { valid: false, reason: 'unavailable' } });
    }
  }

  if (!open) {
    return (
      <button type="button" className="sale-coupon__ask" onClick={() => setOpen(true)}>
        {t('couponAsk')}
      </button>
    );
  }

  const answer = check.phase === 'done' ? check.answer : null;
  const money = (value: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: value % 1 ? 2 : 0 }).format(value);

  return (
    <div className="lead-field sale-coupon" ref={box}>
      <label htmlFor={`${id}-code`}>{t('couponLabel')}</label>
      <div className="sale-coupon__row">
        <input
          id={`${id}-code`}
          type="text"
          value={code}
          maxLength={30}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => set(e.target.value.toUpperCase().replace(/\s+/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void apply();
            }
          }}
          aria-describedby={answer ? `${id}-msg` : undefined}
        />
        <button type="button" onClick={() => void apply()} disabled={!code.trim() || check.phase === 'checking'}>
          {check.phase === 'checking' ? t('couponChecking') : t('couponApply')}
        </button>
      </div>
      {answer && (
        <p id={`${id}-msg`} role="status" className={answer.valid ? 'sale-coupon__ok' : 'sale-coupon__bad'}>
          {answer.valid
            ? answer.kind === 'percent'
              ? t('couponOkPercent', { name: answer.name, pct: answer.value })
              : t('couponOkAmount', { name: answer.name, amount: money(answer.value, answer.currency ?? 'EUR') })
            : t(REASON[answer.reason])}
          {answer.valid && ` ${t('notPeak')}`}
        </p>
      )}
    </div>
  );
}
