/**
 * The tour's page in the language the enquiry was sent from (2026-12-13). A Spanish or Japanese
 * page sends its own localized slug, which only exists under /es or /ja: without the prefix the
 * English site redirected it to the English page, so the team (and Autoura) opened the wrong one.
 */
export function leadTourUrl(site: string, slug: string | null | undefined, locale: string | null | undefined): string | null {
  if (!slug) return null;
  const prefix = locale === 'es' || locale === 'ja' ? `/${locale}` : '';
  return `${site}${prefix}/${slug.replace(/^\/+/, '')}`;
}
