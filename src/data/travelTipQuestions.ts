import type { Locale } from '@/i18n/routing';
import { COMMITMENT_GUIDE } from '@/data/commitments';

/**
 * Six common worries on the Travel Tips landing, each linking to the guide that
 * answers it (pain-point plan 3.3; owner go-ahead 18 Dec 2026). The question text
 * lives in messages (travelTips.questions.<key>); the slugs are the live travelTip
 * slugs in each language.
 */
export const TRAVEL_TIP_QUESTIONS: Array<{ key: string; slug: Record<Locale, string> }> = [
  {
    key: 'hassle',
    slug: {
      en: 'touts-in-egypt',
      es: 'los-buscavidas-en-egipto-como-manejarlos-y-donde-se-concentran',
      ja: 'ejiputo-no-kyakuhiki-touts-e-no-taisho-ho',
    },
  },
  { key: 'cost', slug: slugs('price_promise') },
  {
    key: 'soloWoman',
    slug: {
      en: 'solo-woman-traveler-in-egypt',
      es: 'viajar-sola-a-egipto-el-panorama-real',
      ja: 'josei-no-tame-no-ejiputo-ryoko-gaido',
    },
  },
  { key: 'guide', slug: slugs('shopping_stops') },
  { key: 'cruise', slug: slugs('cruise_vessel_substitution') },
  { key: 'help', slug: slugs('escalation_contact') },
];

function slugs(key: keyof typeof COMMITMENT_GUIDE): Record<Locale, string> {
  const g = COMMITMENT_GUIDE[key];
  return { en: g.en.slug, es: g.es.slug, ja: g.ja.slug };
}
