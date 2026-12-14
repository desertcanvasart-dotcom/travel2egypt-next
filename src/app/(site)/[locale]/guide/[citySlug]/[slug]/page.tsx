import type { Metadata } from 'next';
import { RelatedToursBlock } from '@/components/related-tours/RelatedToursBlock';
import { fallbackTours, splitAfterSection, type ArticleTour } from '@/lib/articleTours';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { redirectForeignSlug } from '@/lib/foreign-slug';
import Image from 'next/image';

import '@/styles/climate-signature.css';
import '@/styles/price-manifest.css';
import { buildMetadata, pathByLocaleFromParentAndSlug } from '@/lib/seo';
import { Breadcrumb } from '@/components/Breadcrumb';
import { JsonLd } from '@/components/JsonLd';
import { PageVideo } from '@/components/video/PageVideo';
import type { PageVideoData } from '@/lib/video';
import ClimateSignature from '@/components/climate/ClimateSignature';
import { splitClimateRegion } from '@/components/climate/splitClimateRegion';
import { climateData } from '@/data/climate';
import PriceManifest from '@/components/prices/PriceManifest';
import { splitPriceRegion } from '@/components/prices/splitPriceRegion';
import { priceData } from '@/data/prices';
import {
  buildBreadcrumbList,
  buildGuideArticleSchema,
  buildPageArticleSchema,
  placeId,
} from '@/lib/structured-data';

import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { client } from '@/sanity/lib/client';
import { pageFetch } from '@/sanity/lib/pageFetch';
import { urlFor } from '@/sanity/lib/image';
import {
  guideArticleBySlugQuery,
  allGuideArticleSlugsQuery,
} from '@/sanity/lib/queries';
import { Body } from '@/components/Body';
import { CityGuideSidebar } from '@/components/CityGuideSidebar';

interface Props {
  params: Promise<{ locale: string; citySlug: string; slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, citySlug, slug } = await params;
  const article = await pageFetch(guideArticleBySlugQuery(locale as Locale), {
    citySlug,
    slug,
  });
  if (!article) return {};
  // Round 3, Task B: meta = seoDescription → seo.metaDescription → summary.
  return buildMetadata({ ...article, seo: { ...(article.seo ?? {}), metaDescription: article.seoDescription || article.seo?.metaDescription || undefined } }, {
    locale: locale as Locale,
    path: `/guide/${citySlug}/${slug}`,
    // Each locale's alternate uses that locale's city slug AND article slug —
    // the parent /guide/<citySlug> segment is localized too, so it must not be
    // pinned to the current request's citySlug.
    pathByLocale: pathByLocaleFromParentAndSlug(
      article.parentCity?.allSlugs,
      article.allSlugs,
      (city: string, s: string) => `/guide/${city}/${s}`
    ),
  });
}

export async function generateStaticParams() {
  const articles: Array<{
    slugs: Array<{ _key: string; current: string }>;
    parentCitySlugs: Array<{ _key: string; current: string }> | null;
  }> = await client.fetch(allGuideArticleSlugsQuery);

  const params: Array<{ locale: string; citySlug: string; slug: string }> = [];
  for (const article of articles) {
    const enSlug = article.slugs?.find((s) => s._key === 'en')?.current;
    const enCitySlug = article.parentCitySlugs?.find((s) => s._key === 'en')
      ?.current;
    if (!enSlug || !enCitySlug) continue;

    for (const locale of routing.locales) {
      const localizedSlug =
        article.slugs.find((s) => s._key === locale)?.current ?? enSlug;
      const localizedCitySlug =
        article.parentCitySlugs?.find((s) => s._key === locale)?.current ??
        enCitySlug;
      params.push({
        locale,
        citySlug: localizedCitySlug,
        slug: localizedSlug,
      });
    }
  }
  return params;
}

const SECTION_LABEL_KEYS: Record<string, string> = {
  introducing: 'introducing',
  'plan-your-trip': 'plan-your-trip',
  'while-you-are-there': 'while-you-are-there',
  'places-to-go': 'places-to-go',
  others: 'others',
};

export default async function GuideArticlePage({ params }: Props) {
  const { locale, citySlug, slug } = await params;
  setRequestLocale(locale);

  const tSections = await getTranslations('guideSections');

  const article = await pageFetch(guideArticleBySlugQuery(locale as Locale), {
    citySlug,
    slug,
  });

  if (!article || !article.parentCity) {
    // Wrong-language slug or city segment (old GSC discoveries) → 308 to the
    // right page.
    if (!article) await redirectForeignSlug('guideArticle', locale, [citySlug, slug]);
    notFound();
  }

  const heroUrl = article.heroImage?.asset
    ? urlFor(article.heroImage).width(1800).height(900).quality(85).url()
    : null;

  // Weather-page hero: the climate signature. `climateData` is keyed by the
  // EN city slug, but the URL's `citySlug` param is locale-specific (e.g.
  // "el-cairo" for es) — resolve the EN slug via parentCity.allSlugs first,
  // same pattern as the hreflang fix in seo.ts. Gated on the structural
  // `kind === 'climate'` discriminator, an existing per-city data entry, AND
  // that entry having editorial copy for the current locale — per-locale
  // graceful degradation: a city missing es/ja copy falls through to the
  // existing photo-hero branch unchanged; non-weather articles never match.
  const enCitySlug =
    article.parentCity.allSlugs?.find((s: { _key: string; current: string }) => s._key === 'en')
      ?.current ?? citySlug;
  const climateRecord =
    article.kind === 'climate' ? climateData[enCitySlug] : undefined;
  const climateEditorial = climateRecord?.editorial[locale as 'en' | 'es' | 'ja'];
  const climate = climateEditorial ? climateRecord : undefined;

  // Per-page rewrite gate. A rewritten weather page carries the inline
  // climate-signature marker in its body: it swaps the boxed-card hero for a
  // full-bleed PHOTO hero and injects the ruled signature inline at the marker.
  // Every un-rewritten weather page has no marker → found:false → boxed hero +
  // untouched body, byte-identical to before this mechanism existed.
  const climateSplit =
    climate && article.body ? splitClimateRegion(article.body) : null;
  const isRewrittenWeather = Boolean(climate && climateSplit?.found);

  const RAIN_DAYS_LABEL: Record<string, string> = {
    en: 'RAIN DAYS',
    es: 'DÍAS DE LLUVIA',
    ja: '降雨日数',
  };

  const sectionLabel = article.section
    ? tSections(SECTION_LABEL_KEYS[article.section] ?? 'others')
    : null;

  // Region crumb for the parent city — anchors to the /guide hub section,
  // whose ids are the siteSettings.guideRegions keys (see the city page).
  const tNav = await getTranslations({ locale, namespace: 'nav' });
  const cityRegion = article.parentCity?.guideRegion as string | undefined;
  const regionLabel = cityRegion
    ? ((article.parentCity?.guideRegionName as string | undefined) ?? null)
    : null;

  const breadcrumbItems = [
    { label: tNav('home'), href: '/' },
    { label: tNav('guide'), href: '/guide' },
    ...(regionLabel && cityRegion
      ? [{ label: regionLabel, href: `/guide#${cityRegion}` }]
      : []),
    { label: article.parentCity.name, href: `/guide/${citySlug}` },
    ...(sectionLabel ? [{ label: sectionLabel }] : []),
    { label: article.title },
  ];
  const breadcrumbSchema = buildBreadcrumbList(
    [
      { name: tNav('home'), path: '/' },
      { name: tNav('guide'), path: '/guide' },
      ...(regionLabel && cityRegion
        ? [{ name: regionLabel, path: `/guide#${cityRegion}` }]
        : []),
      { name: article.parentCity.name, path: `/guide/${citySlug}` },
      ...(sectionLabel
        ? [{ name: sectionLabel, path: `/guide/${citySlug}` }]
        : []),
      { name: article.title, path: `/guide/${citySlug}/${slug}` },
    ],
    locale as Locale
  );

  // `kind === 'attraction'` flips this to TouristAttraction with geo +
  // containedInPlace; every other kind emits Article. The discriminator
  // is set in Studio per the guideArticle schema.
  const guideArticleSchema = buildGuideArticleSchema(
    {
      kind: article.kind,
      title: article.title,
      slug,
      citySlug,
      parentCityName: article.parentCity.name,
      summary: article.summary,
      heroImage: article.heroImage,
      coordinates: article.coordinates,
      monumentType: article.monumentType,
      preciseLocation: article.preciseLocation,
    },
    locale as Locale,
  );

  // Round 3, Task C: priced tour blocks (inline only when hand-set).
  const inlineTours: ArticleTour[] = article.inlineTours ?? [];
  const endTours: ArticleTour[] =
    article.endTours && article.endTours.length > 0
      ? article.endTours
      : await fallbackTours({
          cityIds: article.parentCity?._id ? [article.parentCity._id] : [],
          locale,
          articleTopic: `${article.title ?? ''} ${article.slug ?? ''}`,
          excludeIds: inlineTours.map((t) => t._id),
        });

  const climateHero = Boolean(climate && !isRewrittenWeather);
  const articleHead = (
    <>
      {/* Eyebrow: City · Region — each segment is a link. */}
      <p className="mb-3 font-sans text-xs font-medium uppercase tracking-[0.18em] text-ink-soft">
        <Link href={`/guide/${citySlug}`} className="hover:text-ink">
          {article.parentCity.name}
        </Link>
        {regionLabel && cityRegion && (
          <>
            <span aria-hidden className="mx-2">·</span>
            <Link href={`/guide#${cityRegion}`} className="hover:text-ink">
              {regionLabel}
            </Link>
          </>
        )}
      </p>
      <h1 className="mb-6 font-serif text-5xl font-medium leading-tight text-ink md:text-6xl">
        {article.title}
      </h1>
      {(article.dek || article.summary) && (
        <p className="mb-10 font-serif text-2xl italic leading-relaxed text-ink-soft">
          {article.dek || article.summary}
        </p>
      )}
    </>
  );

  return (
    <article>
      <JsonLd
        data={[
          guideArticleSchema,
          // Attraction pages: an Article about the place alongside the
          // TouristAttraction (Ahrefs audit, 2026-11-09). Other kinds already
          // emit Article from buildGuideArticleSchema.
          ...(article.kind === 'attraction'
            ? [
                buildPageArticleSchema(
                  {
                    title: article.title,
                    description: article.summary,
                    path: `/guide/${citySlug}/${slug}`,
                    heroImage: article.heroImage,
                    datePublished: article.createdAt,
                    dateModified: article.updatedAt,
                    section: article.parentCity?.name,
                    aboutId: placeId(`/guide/${citySlug}/${slug}`, locale as Locale),
                  },
                  locale as Locale,
                ),
              ]
            : []),
          breadcrumbSchema,
        ]}
      />

      <div className="mx-auto max-w-7xl px-6 py-12">
        <Breadcrumb items={breadcrumbItems} className="mb-8" />

        {/* Title first, then the photo: a visitor from search used to land on a
            460px photo with no headline above the fold (design review #7). */}
        {!climateHero && <header className="max-w-4xl">{articleHead}</header>}

        {/* Weather pages: climate signature (per-locale copy). Otherwise the photo hero. */}
        {climateHero && climate ? (
          <div className="mb-10">
            <ClimateSignature
              title={article.title}
              cityName={article.parentCity.name}
              record={climate}
              copy={{
                ...climate.editorial[locale as 'en' | 'es' | 'ja'],
                rainLabel: RAIN_DAYS_LABEL[locale] ?? RAIN_DAYS_LABEL.en,
              }}
              locale={locale}
            />
          </div>
        ) : (
          heroUrl && (
            <figure className="mb-10">
              <div className="relative aspect-[2/1] w-full overflow-hidden rounded-lg bg-cream-deep">
                <Image
                  src={heroUrl}
                  alt={article.heroImage?.alt || article.title}
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 1200px"
                />
              </div>
              {/* Photo credit — required for Creative Commons images (attribution). */}
              {article.heroImage?.credit && (
                <figcaption className="mt-2 text-right font-sans text-xs text-ink-soft">
                  {article.heroImage.credit}
                </figcaption>
              )}
            </figure>
          )
        )}

        <div className="grid grid-cols-1 gap-16 lg:grid-cols-[1fr_320px]">
          <div>
            {/* Title block: here only when the climate signature replaces the photo
                hero (it opens the page with its own visual); otherwise it sits above
                the photo (design review #7, 19 Nov 2026). */}
            {climateHero && articleHead}
            <PageVideo video={(article as { video?: PageVideoData }).video} pageTitle={article.title} description={article.summary} image={article.heroImage} />
            {(() => {
              // Rewritten weather page: inject the ruled inline climate
              // signature at the marker's position, dropping the marker block.
              // Gated on the per-page marker (isRewrittenWeather), so no
              // un-rewritten weather page reaches this branch.
              if (isRewrittenWeather && climate && climateSplit) {
                return (
                  <div className="prose-editorial max-w-none">
                    <Body value={climateSplit.before} locale={locale as Locale} />
                    <div className="my-10">
                      <ClimateSignature
                        title={article.title}
                        cityName={article.parentCity.name}
                        record={climate}
                        copy={{
                          ...climate.editorial[locale as 'en' | 'es' | 'ja'],
                          rainLabel: RAIN_DAYS_LABEL[locale] ?? RAIN_DAYS_LABEL.en,
                        }}
                        locale={locale}
                        variant="inline"
                      />
                    </div>
                    <Body value={climateSplit.after} locale={locale as Locale} />
                  </div>
                );
              }
              // Ticket-price pages (verified data present): suppress the
              // legacy flattened price bullets at RENDER time and put the
              // PriceManifest in their place. No Sanity content is touched;
              // pages without a priceData entry render exactly as before.
              // Locale gate: 'en' for legacy pages (ES/JA keep bullets until
              // their batch); 'all' for pages created for the manifest.
              const candidate = priceData[article._id];
              const pricePage =
                candidate &&
                (candidate.localeGate === 'all' || locale === 'en')
                  ? candidate
                  : undefined;
              const split =
                pricePage && article.body
                  ? splitPriceRegion(article.body)
                  : null;
              if (pricePage && split?.found) {
                return (
                  <div className="prose-editorial max-w-none">
                    <Body value={split.before} locale={locale as Locale} />
                    <PriceManifest page={pricePage} locale={locale} />
                    <Body value={split.after} locale={locale as Locale} />
                  </div>
                );
              }
              if (pricePage) {
                // No legacy bullet region (a page created for the manifest,
                // or a locale whose body lacks the bullets): body first if
                // any, manifest after.
                return (
                  <div className="prose-editorial max-w-none">
                    {article.body && (
                      <Body value={article.body} locale={locale as Locale} />
                    )}
                    <PriceManifest page={pricePage} locale={locale} />
                  </div>
                );
              }
              const inlineSplit =
                inlineTours.length > 0 ? splitAfterSection(article.body, article.inlineAfterHeading) : null;
              if (inlineSplit) {
                return (
                  <div className="prose-editorial max-w-none">
                    <Body value={inlineSplit[0]} locale={locale as Locale} />
                    <RelatedToursBlock
                      variant="inline"
                      heading={article.inlineHeading || ''}
                      products={inlineTours}
                      locale={locale}
                      articleSlug={`guide/${citySlug}/${article.slug}`}
                    />
                    <Body value={inlineSplit[1]} locale={locale as Locale} />
                  </div>
                );
              }
              return article.body ? (
                <div className="prose-editorial max-w-none">
                  <Body value={article.body} locale={locale as Locale} />
                </div>
              ) : null;
            })()}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <CityGuideSidebar
              citySlug={citySlug}
              cityName={article.parentCity.name}
              subArticles={article.parentCity.subArticles}
              placesToGo={article.parentCity.placesToGo}
              activeArticleSlug={article.slug}
            />
          </aside>
        </div>
      </div>
      {endTours.length >= 2 && (
        <RelatedToursBlock
          variant="end"
          heading={article.endHeading || guideEndHeading(locale, article.parentCity.name)}
          products={endTours}
          locale={locale}
          articleSlug={`guide/${citySlug}/${article.slug}`}
          seeAll={
            article.privateDayHub?.slug
              ? { href: `/${article.privateDayHub.slug}`, label: guideSeeAllLabel(locale, article.parentCity.name) }
              : undefined
          }
        />
      )}
    </article>
  );
}

// Wording reused from the approved homepage day-tour tabs (home-sales/copy.tsx).
function guideSeeAllLabel(locale: string, city: string): string {
  if (locale === 'es') return `Ver todas las excursiones en ${city} →`;
  if (locale === 'ja') return `${city}の日帰りツアーをすべて見る →`;
  return `See all ${city} day tours →`;
}

function guideEndHeading(locale: string, city: string): string {
  if (locale === 'es') return `Tours en ${city}`;
  if (locale === 'ja') return `${city}のツアー`;
  return `Tours in ${city}`;
}
