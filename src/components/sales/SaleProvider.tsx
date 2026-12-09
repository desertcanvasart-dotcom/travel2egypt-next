'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { bestSale, isLive, type SiteSale } from '@/lib/sales/rules';

/**
 * The sales on now (tour sales stage 2, 9 Dec 2026), read once per visit from
 * /api/sales/<locale>. Pages stay cached for a day; the sale price appears
 * after the page loads and never outlives the sale (checked against the clock
 * every minute). No sale, or the request fails: every price stays as it is.
 */
interface TourSale {
  slugs: string[];
  sale: SiteSale;
}

interface Ctx {
  /** The sales on now for a tour, by any of its slugs. */
  salesFor: (slug: string | null | undefined) => SiteSale[];
  now: Date;
}

const SaleContext = createContext<Ctx>({ salesFor: () => [], now: new Date(0) });

export function SaleProvider({ locale, children }: { locale: string; children: ReactNode }) {
  const [list, setList] = useState<TourSale[]>([]);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/sales/${locale}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { sales?: TourSale[] } | null) => {
        if (!cancelled && Array.isArray(d?.sales)) setList(d.sales);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    if (!list.length) return;
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [list.length]);

  const value = useMemo<Ctx>(() => {
    const live = list.filter((x) => isLive(x.sale, now));
    return {
      now,
      salesFor: (slug) => (slug ? live.filter((x) => x.slugs.includes(slug)).map((x) => x.sale) : []),
    };
  }, [list, now]);

  return <SaleContext.Provider value={value}>{children}</SaleContext.Provider>;
}

export const useSales = () => useContext(SaleContext);

/** The better sale on this tour at this price, with the sale price; null when none applies. */
export function useSaleOn(slug: string | null | undefined, eur: number | null | undefined): { sale: SiteSale; now: number } | null {
  const { salesFor } = useSales();
  return typeof eur === 'number' && eur > 0 ? bestSale(eur, salesFor(slug)) : null;
}
