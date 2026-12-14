import { defineField, defineType } from 'sanity';
import { videoField } from './_video';
import { CalendarIcon, EarthGlobeIcon } from '@sanity/icons';

import {
  MIGRATION_GROUP,
  localizedPortableTextField,
  localizedSlugField,
  migrationField,
} from './_helpers';
import {
  tourMetaFields,
  tourTimelineField,
  tourBodyExtraFields,
  tourShapeField,
  tourPriceTiersField,
  tourPriceNoteField,
  tourSingleSupplementField,
  tourTrustFields,
  tourJournalField,
} from './_tourSystemBlocks';

export const tourSchema = defineType({
  name: 'tour',
  title: 'Tour',
  type: 'document',
  icon: EarthGlobeIcon,
  description:
    'Day tours and multi-day packages. Both share this schema. The "Type" field discriminates between them and reveals fields appropriate to each.',
  groups: [
    { name: 'classification', title: 'Type & classification', default: true },
    { name: 'content', title: 'Content' },
    { name: 'itinerary', title: 'Itinerary & details' },
    { name: 'pricing', title: 'Pricing' },
    { name: 'related', title: 'Related content' },
    { name: 'media', title: 'Media' },
    { name: 'meta', title: 'Meta' },
    MIGRATION_GROUP,
  ],
  fields: [
    // ── Classification ────────────────────────────
    defineField({
      name: 'type',
      title: 'Type',
      type: 'string',
      group: 'classification',
      options: {
        list: [
          { title: 'Day tour', value: 'dayTour' },
          { title: 'Package (multi-day)', value: 'package' },
        ],
        layout: 'radio',
      },
      initialValue: 'dayTour',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'tourMode',
      title: 'Tour mode',
      description:
        'Private = exclusive for the booking party. Group = scheduled departure shared with other travelers.',
      type: 'string',
      group: 'classification',
      options: {
        list: [
          { title: 'Private', value: 'private' },
          { title: 'Group', value: 'group' },
        ],
        layout: 'radio',
      },
      validation: (Rule) =>
        Rule.required().error('Every tour requires a mode (private or group)'),
    }),
    defineField({
      name: 'theme',
      title: 'Package theme',
      description: 'Required for packages. Optional for day tours.',
      type: 'reference',
      to: [{ type: 'theme' }],
      group: 'classification',
      hidden: ({ document }) => document?.type !== 'package',
      validation: (Rule) =>
        Rule.custom((value, context) => {
          if (context.document?.type === 'package' && !value) {
            return 'Packages require a theme';
          }
          return true;
        }),
    }),
    defineField({
      name: 'cities',
      title: 'Cities',
      description:
        'Cities visited or operated from. Day tours typically have one; packages have many. Required for day tours; optional for packages (multi-city journeys whose city set is editorial).',
      type: 'array',
      group: 'classification',
      of: [{ type: 'reference', to: [{ type: 'city' }] }],
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const isDayTour = (context.document as { type?: string } | undefined)?.type === 'dayTour';
          if (isDayTour && (!Array.isArray(value) || value.length === 0)) {
            return 'Day tours require at least one city.';
          }
          return true;
        }),
    }),
    defineField({
      name: 'originRegion',
      title: 'Origin region (group packages)',
      description:
        'Traveler-origin segment for small-group multi-day packages. Drives which Group Packages landing page lists this tour.',
      type: 'string',
      group: 'classification',
      options: {
        list: [
          { title: 'Japan & East Asia', value: 'japan-east-asia' },
          { title: 'USA & Canada', value: 'usa-canada' },
          { title: 'UK & Europe', value: 'uk-europe' },
        ],
        layout: 'radio',
      },
      hidden: ({ document }) =>
        (document as { type?: string })?.type !== 'package' ||
        (document as { tourMode?: string })?.tourMode !== 'group',
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const d = context.document as { type?: string; tourMode?: string } | undefined;
          if (d?.type === 'package' && d?.tourMode === 'group' && !value) {
            return 'Group packages require an origin region';
          }
          return true;
        }),
    }),
    defineField({
      name: 'durationDays',
      title: 'Duration (days)',
      description: 'For day tours: 1. For packages: total days.',
      type: 'number',
      group: 'classification',
      validation: (Rule) => Rule.required().min(1).max(60),
    }),
    defineField({
      name: 'durationHours',
      title: 'Duration (hours)',
      description: 'Day-tour granularity (e.g., 4h half-day, 8h full-day, 12h long-day).',
      type: 'number',
      group: 'classification',
      hidden: ({ document }) => document?.type !== 'dayTour',
      validation: (Rule) => Rule.positive().precision(1),
    }),
    defineField({
      name: 'durationLabel',
      title: 'Duration label',
      description:
        'Human-readable duration shown on cards and headers. E.g. "Full day, ~9 hours" or "8 days / 7 nights".',
      type: 'internationalizedArrayString',
      group: 'classification',
    }),
    // ── Tour-system meta row (journey-3 single) ──
    ...tourMetaFields,

    // ── Content ────────────────────────────
    defineField({
      name: 'title',
      title: 'Title',
      type: 'internationalizedArrayString',
      group: 'content',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      ...localizedSlugField(),
      group: 'content',
    } as any),
    defineField({
      name: 'summary',
      title: 'Summary',
      description: 'One or two sentences. Shown on cards and search results.',
      type: 'internationalizedArrayText',
      group: 'content',
      validation: (Rule) => Rule.required(),
    }),
    defineField(
      localizedPortableTextField('body', {
        title: 'Body',
        description: 'Editorial description of the tour. Operator-quality detail.',
        group: 'content',
      }) as any
    ),
    defineField(
      localizedPortableTextField('practicalInfo', {
        title: 'Practical information',
        description:
          'Optional. Shown after the day-by-day itinerary: timing notes, what to bring, guest questions, meeting point, cancellation terms. Locale-strict — a language without its own text shows nothing (no English fallback).',
        group: 'content',
      }) as any
    ),

    // ── Itinerary & details ────────────────────────────
    defineField({
      name: 'days',
      title: 'Itinerary days',
      description:
        'Day-by-day tour itinerary. Mapper populates dayNumber, title, cities, morning, lunch, and afternoon; operator enriches the remaining fields during editorial pass.',
      type: 'array',
      group: 'itinerary',
      hidden: ({ document }) => (document as { tourMode?: string })?.tourMode === 'private',
      of: [
        {
          type: 'object',
          name: 'tourDay',
          title: 'Day',
          fields: [
            defineField({
              name: 'dayNumber',
              title: 'Day number',
              type: 'number',
              validation: (Rule) => Rule.required().min(1).integer(),
            }),
            defineField({
              name: 'title',
              title: 'Day title',
              description: 'e.g. "Arrival in Cairo" or "Felucca to Aswan"',
              type: 'internationalizedArrayString',
            }),
            defineField({
              name: 'cities',
              title: 'Cities visited this day',
              type: 'array',
              of: [{ type: 'reference', to: [{ type: 'city' }] }],
            }),
            defineField(
              localizedPortableTextField('morning', {
                title: 'Morning',
                description: 'Morning activity narrative. Migrated from WP source where applicable; operator may enrich.',
              }) as any
            ),
            defineField({
              name: 'lunch',
              title: 'Lunch',
              description: 'Lunch context — typically a restaurant name or short description.',
              type: 'internationalizedArrayString',
            }),
            defineField(
              localizedPortableTextField('afternoon', {
                title: 'Afternoon',
                description: 'Afternoon activity narrative.',
              }) as any
            ),
            defineField({
              name: 'meals',
              title: 'Meals included',
              description: 'e.g. "Breakfast, Dinner". Operator-authored.',
              type: 'internationalizedArrayString',
            }),
            defineField({
              name: 'accommodation',
              title: 'Accommodation',
              description: 'Hotel or cruise name for the night. Operator-authored.',
              type: 'internationalizedArrayString',
            }),
            defineField({
              name: 'highlights',
              title: 'Day highlights',
              description: 'Short list of what makes this day distinctive. Operator-authored.',
              type: 'array',
              of: [
                {
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'value',
                      title: 'Day highlights (per locale)',
                      type: 'array',
                      of: [{ type: 'string' }],
                    }),
                  ],
                  preview: {
                    select: { key: '_key', count: 'value' },
                    prepare({ key, count }: any) {
                      return {
                        title: `Day highlights — ${key?.toUpperCase()}`,
                        subtitle: `${count?.length || 0} items`,
                      };
                    },
                  },
                },
              ],
            }),
            defineField({
              name: 'transport',
              title: 'Transport',
              description: 'e.g. "Flight to Aswan; private car to hotel". Operator-authored.',
              type: 'internationalizedArrayString',
            }),
            defineField({
              name: 'suggestedActivities',
              title: 'Suggested activities',
              description: 'Optional add-ons or recommendations for free time. Operator-authored.',
              type: 'array',
              of: [
                {
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'value',
                      title: 'Suggested activities (per locale)',
                      type: 'array',
                      of: [{ type: 'string' }],
                    }),
                  ],
                  preview: {
                    select: { key: '_key', count: 'value' },
                    prepare({ key, count }: any) {
                      return {
                        title: `Suggested activities — ${key?.toUpperCase()}`,
                        subtitle: `${count?.length || 0} items`,
                      };
                    },
                  },
                },
              ],
            }),
            defineField({
              name: 'paceRating',
              title: 'Pace rating',
              description: '1 (relaxed) to 5 (intense). Operator-authored.',
              type: 'number',
              validation: (Rule) => Rule.min(1).max(5).integer(),
            }),
            defineField({
              name: 'photoSpots',
              title: 'Photo spots',
              description: 'Notable photo opportunities for the day. Operator-authored.',
              type: 'array',
              of: [
                {
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'value',
                      title: 'Photo spots (per locale)',
                      type: 'array',
                      of: [{ type: 'string' }],
                    }),
                  ],
                  preview: {
                    select: { key: '_key', count: 'value' },
                    prepare({ key, count }: any) {
                      return {
                        title: `Photo spots — ${key?.toUpperCase()}`,
                        subtitle: `${count?.length || 0} items`,
                      };
                    },
                  },
                },
              ],
            }),
          ],
          preview: {
            select: {
              dayNumber: 'dayNumber',
              title: 'title',
            },
            prepare(selection: { dayNumber?: number; title?: Array<{ _key: string; value?: string }> }) {
              const { dayNumber, title } = selection;
              const en = Array.isArray(title) ? title.find((t) => t._key === 'en')?.value : undefined;
              return {
                title: `Day ${dayNumber ?? '?'}${en ? ` — ${en}` : ''}`,
                media: CalendarIcon,
              };
            },
          },
        },
      ],
    }),
    defineField({
      name: 'highlights',
      title: 'Highlights',
      description: 'Bullet experience moments — what the visitor will actually do.',
      type: 'array',
      group: 'itinerary',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'value',
              title: 'Highlights (per locale)',
              type: 'array',
              of: [{ type: 'string' }],
            }),
          ],
          preview: {
            select: { key: '_key', count: 'value' },
            prepare({ key, count }: any) {
              return {
                title: `Highlights — ${key?.toUpperCase()}`,
                subtitle: `${count?.length || 0} items`,
              };
            },
          },
        },
      ],
    }),
    // Product page template (2026-11-09): Included / Not included and the
    // "Itinerary at a glance", extracted from each product's own text. Every
    // item carries its language, the exact source sentence it came from and a
    // review flag; the site renders ONLY items the owner approved
    // (needsReview = false). These replace the old rich-text inclusions /
    // exclusions fields, which no tour ever used.
    defineField({
      name: 'inclusions',
      title: 'Included (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: 'One row per item and language. Shown only when "Needs review" is off.',
      of: [{ type: 'productFact' }],
    }),
    defineField({
      name: 'exclusions',
      title: 'Not included (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: 'One row per item and language. Shown only when "Needs review" is off.',
      of: [{ type: 'productFact' }],
    }),
    // Multi-day itinerary format (2026-11-16): the numbered day blocks and
    // the journey intro around them replace "Itinerary at a glance" and the
    // essay's H2 sections. The essay itself stays in `body`; each day's
    // "More about this stop" points at its blocks by _key.
    defineField({
      name: 'itineraryIntro',
      title: 'Journey intro (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: 'One row per language: opening, why this route works, stay and travel, who it suits.',
      of: [{ type: 'itineraryIntro' }],
    }),
    // Day-tour format (2026-11-16): "Your day" timeline and its intro.
    defineField({
      name: 'dayTourIntro',
      title: 'Day-tour intro (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: 'Day tours only. One row per language: opening, why the day runs this way, pickup / back / lunch, who it suits.',
      of: [{ type: 'dayTourIntro' }],
    }),
    defineField({
      name: 'dayTimeline',
      title: 'Your day (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: 'Day tours only. One row per part of the day and language, in order. Renders when every row and the intro in that language are approved.',
      of: [{ type: 'dayTourPeriod' }],
    }),
    defineField({
      name: 'itineraryDays',
      title: 'Your days (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: 'One row per day and language. The day blocks render only when every day and the journey intro in that language are approved. Approved overnights also drive the panel Nights count.',
      of: [{ type: 'itineraryDay' }],
    }),
    // Product page right column (2026-11-11): "Your route" (multi-day) and
    // "Make it your own", extracted from the product's own text with the
    // source sentence kept; shown only once the owner approves them.
    defineField({
      name: 'routeLegs',
      title: 'Route legs (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: 'One row per leg and language, in order. "Your route" and the Route row render only when every leg is approved.',
      of: [{ type: 'routeLeg' }],
    }),
    defineField({
      name: 'customisationOptions',
      title: 'Make it your own (review-gated)',
      type: 'array',
      group: 'itinerary',
      description: '1–4 changes the product text already offers, one short line each, per language. Shown only when "Needs review" is off.',
      of: [{ type: 'productFact' }],
    }),
    defineField(
      localizedPortableTextField('itinerary', {
        title: 'Legacy itinerary (deprecated)',
        description:
          'Deprecated freeform itinerary PT. Superseded by Itinerary days above. Kept temporarily so production tours keep rendering during the frontend transition; do not edit on new tours.',
        group: 'itinerary',
      }) as any
    ),

    // ── Tour-system structured fields (journey-3 single) ──
    tourTimelineField,
    ...tourBodyExtraFields,
    tourShapeField,

    // ── Pricing (consultation-only — indicative direction only) ────────────────────
    defineField({
      name: 'priceIndication',
      title: 'Indicative pricing',
      description:
        'Optional. Rough pricing direction shown on the tour page. Format like: "from €75 per person, depending on group size and inclusions". This is not a transactional price — final pricing comes from the concierge conversation.',
      type: 'internationalizedArrayString',
      group: 'pricing',
    }),
    tourPriceTiersField,
    tourPriceNoteField,
    tourSingleSupplementField,

    // ── Booked on Sawa (group day tours, owner 27 Nov 2026) ───────────
    defineField({
      name: 'sawaUrl',
      title: 'Book on Sawa (group tours)',
      description:
        'The same tour on sawa.tours, our group-tours site. When set on a GROUP tour, the page\'s booking buttons go to this Sawa page instead of opening our enquiry form (dates, price and booking are handled on Sawa). Set the "From" price to Sawa\'s 8-seat price. Leave empty to keep our own enquiry form.',
      type: 'url',
      group: 'pricing',
      hidden: ({ document }) => document?.tourMode !== 'group',
      validation: (Rule) =>
        Rule.uri({ scheme: ['https'] }).custom((v) =>
          !v || /^https:\/\/sawa\.tours\/(tour|package)\/[a-z0-9-]+$/.test(String(v)) ? true : 'Must be a sawa.tours tour or package page, e.g. https://sawa.tours/tour/<slug>',
        ),
    }),

    // ── Live prices from Autoura (price calculator, 29 Nov 2026) ──────
    defineField({
      name: 'autouraSlug',
      title: 'Autoura slug (live prices)',
      description:
        "The tour's slug on the Autoura publish site (data feed /tours/{slug}). Prices on the page come from Autoura when set.",
      type: 'string',
      group: 'pricing',
      // Private tours only: group tours are booked on Sawa, never priced here.
      hidden: ({ document }) => document?.tourMode === 'group',
      validation: (Rule) =>
        Rule.custom((v) =>
          !v || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(v)) ? true : 'Lowercase letters, digits and single hyphens only, e.g. giza-pyramids-day-tour',
        ),
    }),

    defineField({
      name: 'groupPrices',
      title: 'Price per group size (from Autoura)',
      description:
        "Per-person price for 1–8 travellers, per guide language, computed by Autoura's pricing engine and written by scripts/autoura/sync-group-prices.mjs. Do not edit here: fix the rates in Autoura and re-run the sync. A language with no row shows no price table on that language's page.",
      type: 'array',
      group: 'pricing',
      readOnly: true,
      hidden: ({ document }) => document?.tourMode === 'group',
      of: [
        {
          type: 'object',
          name: 'groupPriceLang',
          fields: [
            defineField({ name: 'lang', title: 'Guide language', type: 'string' }),
            defineField({
              name: 'bands',
              title: 'Per person by group size (EUR)',
              type: 'array',
              of: [
                {
                  type: 'object',
                  name: 'groupPriceBand',
                  fields: [
                    defineField({ name: 'minPax', type: 'number' }),
                    defineField({ name: 'maxPax', type: 'number' }),
                    defineField({ name: 'perPerson', type: 'number' }),
                  ],
                  preview: {
                    select: { a: 'minPax', b: 'maxPax', p: 'perPerson' },
                    prepare: ({ a, b, p }: { a?: number; b?: number; p?: number }) => ({ title: a === b ? `${a} travellers` : `${a}–${b} travellers`, subtitle: p != null ? `€${p} per person` : '' }),
                  },
                },
              ],
            }),
          ],
          preview: { select: { lang: 'lang' }, prepare: ({ lang }: { lang?: string }) => ({ title: `Guide: ${lang ?? '?'}` }) },
        },
      ],
    }),
    defineField({
      name: 'groupPricesSource',
      title: 'Group prices: Autoura template and sync date',
      type: 'string',
      group: 'pricing',
      readOnly: true,
      hidden: ({ document }) => document?.tourMode === 'group',
    }),

    // ── Scheduled departures (group packages only) ────────────────────
    defineField({
      name: 'basePrice',
      title: 'Base price (per person, EUR)',
      description:
        'Per-person price for a standard scheduled departure. Leave unset → each date uses the tour\'s "From" price (priceFrom), peak dates adding the uplift; with neither set the date shows "On inquiry". Number only — never a symbol.',
      type: 'number',
      group: 'pricing',
    }),
    defineField({
      name: 'peakUpliftPct',
      title: 'Peak uplift (%)',
      description: 'Percent added to the base price on departures flagged as peak (e.g. late December). Default 30.',
      type: 'number',
      initialValue: 30,
      group: 'pricing',
    }),
    defineField({
      name: 'privateGuiding',
      title: 'Fixed dates, private guiding',
      description:
        'For a tour with fixed departure dates where the guiding, car and sightseeing are private to the booking party (e.g. the long Nile cruises: only the ship\'s dates are fixed). Shown as "Private tour" on the page and in the departures list.',
      type: 'boolean',
      group: 'pricing',
      initialValue: false,
    }),
    defineField({
      name: 'maxGroup',
      title: 'Max group size',
      description: 'The cap on a scheduled small-group departure (e.g. 12). Shown in the meta row + rail.',
      type: 'number',
      group: 'pricing',
    }),
    defineField({
      name: 'departures',
      title: 'Scheduled departures',
      description:
        'Fixed departure dates for a group package. The end date is derived from the duration; the row price is the base price (×(1+uplift) when peak). Status and places are optional and omit cleanly when unset.',
      type: 'array',
      group: 'pricing',
      of: [
        {
          type: 'object',
          name: 'departure',
          fields: [
            defineField({
              name: 'startDate',
              title: 'Start date',
              type: 'date',
              options: { dateFormat: 'YYYY-MM-DD' },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'isPeak',
              title: 'Peak date',
              description: 'Applies the peak uplift to this departure (dormant until a base price is set).',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'status',
              title: 'Status (optional)',
              type: 'string',
              options: {
                list: [
                  { title: 'Guaranteed', value: 'guaranteed' },
                  { title: 'Few places', value: 'few' },
                  { title: 'Available', value: 'available' },
                  { title: 'Sold out', value: 'soldout' },
                  { title: 'On request', value: 'onrequest' },
                ],
                layout: 'radio',
              },
            }),
            defineField({
              name: 'placesLeft',
              title: 'Places left (optional)',
              type: 'number',
            }),
          ],
          preview: {
            select: { date: 'startDate', status: 'status', peak: 'isPeak' },
            prepare({ date, status, peak }) {
              return { title: date || 'Departure', subtitle: [status, peak ? 'peak' : null].filter(Boolean).join(' · ') };
            },
          },
        },
      ],
    }),

    // ── Related ────────────────────────────
    defineField({
      name: 'faq',
      title: 'FAQ',
      description:
        'Optional FAQ shown near the end of the tour page; also emitted as FAQPage markup. Same item type as the hub FAQs.',
      type: 'array',
      group: 'content',
      of: [{ type: 'landingFaqItem' }],
    }),
    defineField({
      name: 'relatedTours',
      title: 'Related tours',
      type: 'array',
      group: 'related',
      of: [{ type: 'reference', to: [{ type: 'tour' }] }],
    }),
    defineField({
      name: 'relatedGuides',
      title: 'Related guide content',
      type: 'array',
      group: 'related',
      of: [
        { type: 'reference', name: 'cityRef', to: [{ type: 'city' }] },
        { type: 'reference', name: 'guideArticleRef', to: [{ type: 'guideArticle' }] },
      ],
    }),
    defineField({
      name: 'relatedTravelerStories',
      title: 'Traveler stories',
      description: 'Reviews from travelers who took this tour.',
      type: 'array',
      group: 'related',
      of: [{ type: 'reference', to: [{ type: 'travelerStory' }] }],
    }),
    ...tourTrustFields,
    tourJournalField,

    // ── Media ────────────────────────────
    defineField({
      name: 'heroImage',
      title: 'Hero image',
      type: 'localizedImage',
      group: 'media',
    }),
    videoField({ group: 'media' }),
    defineField({
      name: 'gallery',
      title: 'Gallery',
      type: 'array',
      group: 'media',
      of: [{ type: 'localizedImage' }],
    }),

    // ── Meta ────────────────────────────
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
      group: 'meta',
    }),
    migrationField(),
  ],
  preview: {
    select: {
      title: 'title',
      type: 'type',
      mode: 'tourMode',
      duration: 'durationDays',
      slug: 'slug',
      media: 'heroImage',
    },
    prepare({ title, type, mode, duration, slug, media }) {
      const en = Array.isArray(title)
        ? title.find((t: any) => t._key === 'en')?.value
        : title;
      const enSlug = Array.isArray(slug)
        ? slug.find((s: any) => s._key === 'en')?.value?.current
        : undefined;
      const typeLabel =
        type === 'package'
          ? `Package · ${duration}d`
          : `Day tour${mode ? ` (${mode})` : ''}`;
      const subtitle = enSlug ? `${typeLabel}  ·  /${enSlug}` : typeLabel;
      return {
        title: en || 'Untitled tour',
        subtitle,
        media,
      };
    },
  },
});
