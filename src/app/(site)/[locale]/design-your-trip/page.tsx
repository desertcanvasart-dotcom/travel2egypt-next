import type { Metadata } from 'next';
import { groq } from 'next-sanity';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';

import { TripPlanner, type PlannerTour } from '@/components/planner/TripPlanner';
import { PLACE_IDS, PLACES } from '@/lib/planner/places';
import { PACKAGE_PLACES, type PricedPackage } from '@/lib/planner/similar';
import { buildStaticMetadata } from '@/lib/seo';
import { client } from '@/sanity/lib/client';
import '@/styles/planner.css';

/**
 * "Design your own Egypt": map route-builder with an enquiry form. English only. Open to Google since 8 Dec 2026
 * (owner); a route in the link (?route=…) has this page as its canonical.
 */
export const revalidate = 3600;

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticMetadata({
    locale: 'en',
    path: '/design-your-trip',
    title: 'Design Your Own Egypt Trip: Map & Route Planner | Travel2Egypt',
    description: 'Tap the places you want to see on the map, pick your day tours and build one trip through Egypt. Send us your route for a free day-by-day plan and a firm price.',
    availableLocales: ['en'],
  });
}

const toursQuery = groq`*[_type == "tour" && hidden != true && slug[_key == "en"][0].value.current in $slugs]{
  "slug": slug[_key == "en"][0].value.current,
  "title": title[_key == "en"][0].value,
  type,
  durationDays,
  durationHours,
  "length": durationLabel[_key == "en"][0].value,
  tourMode,
  priceFrom
}`;

export default async function DesignYourTripPage({ params }: Props) {
  const { locale } = await params;
  if (locale !== 'en') notFound();
  setRequestLocale(locale);

  const slugs = [...new Set([...PLACE_IDS.flatMap((id) => PLACES[id].tours), ...Object.keys(PACKAGE_PLACES)])];
  const rows = await client.fetch<Array<{ slug: string; title: string | null; type: string | null; durationDays: number | null; durationHours: number | null; length: string | null; tourMode: string | null; priceFrom: number | null }>>(
    toursQuery, { slugs }, { next: { revalidate: 3600 } },
  );
  const tours: Record<string, PlannerTour> = {};
  const packages: PricedPackage[] = [];
  for (const r of rows) {
    if (!r.title) continue;
    tours[r.slug] = {
      slug: r.slug,
      title: r.title,
      ...(r.type === 'dayTour' && r.durationHours ? { hours: r.durationHours, length: r.length ?? undefined } : {}),
    };
    if (PACKAGE_PLACES[r.slug] && r.priceFrom && r.durationDays && r.tourMode === 'private') {
      packages.push({ slug: r.slug, title: r.title, days: r.durationDays, priceFrom: r.priceFrom });
    }
  }

  return (
    <div className="tp">
      {/* The page has its own form: hides the footer's. */}
      <span data-end-form hidden />
      <header className="tp-head">
        <h1>Design your own Egypt</h1>
        <p>Tap the places you want to see and pick your tours in each. They join up into one trip, with the days and the travel between them.</p>
      </header>
      <TripPlanner tours={tours} packages={packages} />
    </div>
  );
}
