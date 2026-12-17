import { getTranslations } from 'next-intl/server';

import { COMMITMENT_GUIDE, COMMITMENTS_CHECKED, commitmentsFor, type CommitmentKey } from '@/data/commitments';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

/**
 * "What we promise" on a tour page: the owner-locked promises that apply to this
 * tour (tourPromiseKeys), each with a link to the travel tip that explains it.
 */
export async function TourPromises({ locale, keys }: { locale: Locale; keys: CommitmentKey[] }) {
  const items = commitmentsFor(keys, locale);
  if (items.length === 0) return null;
  const t = await getTranslations({ locale, namespace: 'productPanel' });
  return (
    <section className="pdp-factsblock pdp-promises" aria-labelledby="pdp-promises-h">
      <div>
        <h2 id="pdp-promises-h">{t('promises')}</h2>
        <ul>
          {items.map(({ key, text }) => {
            const guide = COMMITMENT_GUIDE[key as CommitmentKey][locale];
            return (
              <li key={key}>
                <p>{text}</p>
                <Link href={`/travel-tips/${guide.slug}`}>{guide.title}</Link>
              </li>
            );
          })}
        </ul>
        <small>{COMMITMENTS_CHECKED[locale]}</small>
      </div>
    </section>
  );
}
