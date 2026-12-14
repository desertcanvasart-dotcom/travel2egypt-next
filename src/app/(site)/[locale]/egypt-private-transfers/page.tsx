import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { type Locale } from '@/i18n/routing';
import { buildStaticMetadata } from '@/lib/seo';
import { productsBySlugs } from '@/lib/curatedTours';
import { TRANSFER_GROUPS, TRANSFERS_HUB_PATH, type Kind } from '@/lib/transfersHub';
import { buildBreadcrumbList, buildItemListSchema } from '@/lib/structured-data';
import { JsonLd } from '@/components/JsonLd';
import { PageVideo } from '@/components/video/PageVideo';
import { videoProjection, type PageVideoData } from '@/lib/video';
import { client } from '@/sanity/lib/client';
import { Price } from '@/components/Price';
import { LeadButton } from '@/components/leads/LeadProvider';

import '@/styles/tour-system.css';
import '@/styles/packages-hub.css';

/**
 * Private transfers comparison page (audit, 14 Dec 2026): every transfer
 * product on one page, in three tables (lib/transfersHub.ts says which).
 * A product that is hidden or missing drops out.
 */
const KIND_KEY = { direct: 'kindDirect', sightseeing: 'kindSightseeing', airport: 'kindAirport', day: 'kindDay' } as const;
const PATH = TRANSFERS_HUB_PATH;
const GROUPS = TRANSFER_GROUPS;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'transfersHub' });
  return buildStaticMetadata({
    locale: locale as Locale,
    path: PATH,
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

export default async function EgyptPrivateTransfersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const t = await getTranslations('transfersHub');
  const tNav = await getTranslations('nav');

  const products = await productsBySlugs(GROUPS.flatMap((g) => g.rows.map((r) => r.slug)), locale);
  const bySlug = new Map(products.map((p) => [p.enSlug, p]));
  // Optional page video: set in Site settings; the cover is the first transfer's photo.
  const hubVideo: { video?: PageVideoData; poster?: unknown } | null = await client.fetch(
    `*[_type == "siteSettings"][0]{ ${videoProjection(locale, 'transfersVideo')}, "poster": *[_type == "tour" && slug[_key == "en"][0].value.current == $first][0].heroImage }`,
    { first: GROUPS[0].rows[0].slug },
  );
  const [fromBefore, fromAfter] = (t.raw('from') as string).split('{price}') as [string, string];

  const time = (hours?: number | null, kind?: Kind) => {
    if (typeof hours !== 'number' || hours <= 0) return '';
    if (hours < 1) return t('minutes', { n: Math.round(hours * 60) });
    return kind === 'day' || kind === 'sightseeing' ? t('fullDay', { n: hours }) : t('hours', { n: hours });
  };

  const groups = GROUPS.map((g) => ({
    key: g.key,
    rows: g.rows.flatMap((r) => {
      const p = bySlug.get(r.slug);
      return p ? [{ ...r, p }] : [];
    }),
  })).filter((g) => g.rows.length > 0);

  return (
    <div className="tour-doc lvl-category lvl-hub" lang={locale}>
      <JsonLd
        data={[
          buildBreadcrumbList(
            [
              { name: tNav('home'), path: '/' },
              { name: t('title'), path: PATH },
            ],
            loc,
          ),
          buildItemListSchema(
            products.map((p) => ({ ...p, slug: p.slug })),
            loc,
          ),
        ]}
      />

      <div className="t2e-wrap">
        <nav className="t2e-crumb" aria-label="Breadcrumb">
          <ol>
            <li><Link href="/">{tNav('home')}</Link></li>
            <li>{t('title')}</li>
          </ol>
        </nav>
        <header className="masthead hub-mast">
          <div className="mast-lead">
            <span className="t2e-kicker">{t('kicker')}</span>
            <h1 className="mast-title">{t('title')}</h1>
            <p className="mast-tag">{t('dek')}</p>
            <div className="hub-cta">
              <LeadButton source="day_tour_hub" className="hub-btn">
                {t('cta')} <span aria-hidden>→</span>
              </LeadButton>
            </div>
          </div>
        </header>
      </div>

      <PageVideo video={hubVideo?.video} pageTitle={t('title')} description={t('metaDescription')} image={hubVideo?.poster} wrapClassName="t2e-wrap video-slot-wrap" />

      {groups.map((g, gi) => (
        <section className="tf-sec" key={g.key} aria-labelledby={`h-tf-${g.key}`}>
          <div className="t2e-wrap">
            <div className="t2e-section-head">
              <div>
                <span className="t2e-kicker">{t(`${g.key}Kicker`)}</span>
                <h2 id={`h-tf-${g.key}`}>{t(`${g.key}Title`)}</h2>
              </div>
              <p>{t(`${g.key}Intro`)}</p>
            </div>
            <table className="tf-table">
              <thead>
                <tr>
                  <th scope="col">{t('colRoute')}</th>
                  <th scope="col">{t('colType')}</th>
                  <th scope="col">{t('colTime')}</th>
                  <th scope="col">{t('colPrice')}</th>
                </tr>
              </thead>
              <tbody>
                {g.rows.map(({ p, kind }) => {
                  const priced = typeof p.priceFrom === 'number' && p.priceFrom > 0;
                  return (
                    <tr key={p._id}>
                      <td><Link href={`/${p.slug}`}>{p.title}</Link></td>
                      <td data-label={t('colType')}>{t(KIND_KEY[kind])}</td>
                      <td data-label={t('colTime')}>{time(p.durationHours, kind)}</td>
                      <td className="tf-price" data-label={t('colPrice')}>
                        {priced ? (
                          <>
                            {fromBefore}
                            <Price eur={p.priceFrom as number} />
                            {fromAfter}
                            <small>{p.priceBasis === 'perCar' ? t('perCar') : t('perPerson')}</small>
                          </>
                        ) : (
                          t('onRequest')
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {gi === 0 && <p className="tf-note">{t('priceNote')}</p>}
          </div>
        </section>
      ))}
    </div>
  );
}
