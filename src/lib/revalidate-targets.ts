/**
 * Which pages to refresh when a Sanity document is published, changed or
 * deleted (POST /api/revalidate). Pages otherwise refresh once a day.
 *
 *  - the document's own page in every language, at its old and new address;
 *  - the lists that show it. Tours, hubs and cruises refresh every commercial
 *    page, so a price never differs between a tour and the cards that sell it;
 *  - site-wide settings refresh everything.
 *
 * Paths are the internal ones (/en/… included), plus the public English ones; `page` entries are route files.
 * Refreshing only marks a page as old: it is rebuilt when someone next opens it.
 */
import { routing } from '@/i18n/routing';
import { pathFromDoc, type SitemapDocType } from './path-from-doc';

export interface SlugState {
  /** Field-level i18n: one slug per language. */
  slugs?: Array<{ _key?: string | null; current?: string | null } | null> | null;
  /** Document-level i18n (article, foodArticle): one slug, one language. */
  slug?: string | null;
  language?: string | null;
}
export interface PublishedDoc {
  _id: string;
  _type: string;
  before?: SlugState | null;
  after?: SlugState | null;
  /** guideArticle: its city's slugs (a webhook can follow references only at the top level). */
  citySlugs?: SlugState['slugs'];
}
export interface Targets {
  everything: boolean;
  /** Exact paths. */
  paths: string[];
  /** Route files: every page built from them. */
  routes: string[];
}

const ROOT = '/(site)/[locale]';
const COMMERCIAL = [
  '', '/[...rest]', '/egypt-travel-packages', '/private-day-tours', '/group-day-tours', '/small-group-travel-packages',
  '/group-departures', '/nile-cruises', '/nile-cruises/[slug]', '/design-your-trip', '/journeys',
  '/journeys/the-cultural-traveller', '/journeys/travelling-in-style', '/journeys/first-time-in-egypt',
  '/journeys/coming-back', '/journeys/desert-and-quiet', '/journeys/travelling-as-a-family',
];
const BLOG = ['/blog', '/blog/category/[slug]'];
const WIKI = ['/wiki', '/wiki/monuments', '/wiki/people', '/wiki/deities', '/wiki/dynasties'];

/** Lists to refresh, by document type. */
export const LISTS: Record<string, string[]> = {
  tour: COMMERCIAL, tourLanding: COMMERCIAL, tourCategory: COMMERCIAL, theme: COMMERCIAL,
  nileCruise: COMMERCIAL, nileCruisesArchive: ['/nile-cruises'], dayToursArchive: ['/private-day-tours', '/group-day-tours'],
  homePage: [''],
  article: BLOG, editorialCategory: BLOG, editorialPage: BLOG,
  city: ['/guide', '/guide/[citySlug]', '/guide/[citySlug]/[slug]'],
  guideArticle: ['/guide', '/guide/[citySlug]'],
  travelTip: ['/travel-tips'], travelTipCategory: ['/travel-tips'], travelTipsArchive: ['/travel-tips'],
  hotel: ['/hotels'], hotelsArchive: ['/hotels'],
  foodArticle: ['/food'], foodHub: ['/food'],
  fieldGuide: ['/resources'],
  faqEntry: ['/faq'], faqCategory: ['/faq'],
  legalPage: ['/terms', '/privacy-policy', '/cookie-policy', '/disclaimer'],
  wikiMonument: WIKI, wikiPerson: WIKI, wikiDeity: WIKI, wikiDynasty: WIKI,
};
const EVERYTHING = new Set(['siteSettings']);

const bySlug = (list: SlugState['slugs'], locale: string) =>
  list?.find((s) => s?._key === locale)?.current ?? null;

function ownPaths(type: string, state: SlugState | null | undefined, citySlugs: SlugState['slugs']): string[] {
  if (!state) return [];
  const out: string[] = [];
  const add = (locale: string, slug: string | null, city: string | null) => {
    const path = slug ? pathFromDoc({ type: type as SitemapDocType, slug, parentCitySlug: city }) : null;
    if (!path) return;
    out.push(`/${locale}${path}`);
    // Next matches addresses letter by letter and stores Japanese ones encoded (%E3…).
    // encodeURI leaves a plain address unchanged; the Set below drops the repeat.
    out.push(encodeURI(`/${locale}${path}`));
    // Next stores a page under the address it was rendered for: /en/… at build
    // time, but the visitor's address (no /en) once it has been refreshed.
    if (locale === routing.defaultLocale) out.push(path);
  };
  for (const locale of routing.locales) {
    if (state.language) {
      if (state.language === locale) add(locale, state.slug ?? null, null);
      continue;
    }
    // A document with no slug in this language is served at its English one.
    add(
      locale,
      bySlug(state.slugs, locale) ?? bySlug(state.slugs, 'en'),
      bySlug(citySlugs, locale) ?? bySlug(citySlugs, 'en'),
    );
  }
  return out;
}

export function targetsFor(doc: PublishedDoc): Targets {
  if (doc._id.startsWith('drafts.') || doc._id.startsWith('versions.')) return { everything: false, paths: [], routes: [] };
  if (EVERYTHING.has(doc._type)) return { everything: true, paths: [], routes: [] };
  return {
    everything: false,
    paths: [...new Set([...ownPaths(doc._type, doc.before, doc.citySlugs), ...ownPaths(doc._type, doc.after, doc.citySlugs)])],
    routes: (LISTS[doc._type] ?? []).map((r) => `${ROOT}${r}`),
  };
}
