import { defineField } from 'sanity';

/**
 * Portable-text blocks shared by archive-settings essays (hotels, day tours,
 * and future archives). Passed to `localizedPortableTextField({ extraBlocks })`:
 *
 *  - definitionList: term + description rows — the Hotel Grade Concept grades,
 *    the private-day-tour tiers, etc. Rendered by the `definitionList` case in
 *    components/Body.tsx.
 *  - conciergeNote: a short first-person aside in the concierge voice. Rendered
 *    by the `conciergeNote` case in components/Body.tsx.
 */

export const DEFINITION_LIST_BLOCK = {
  type: 'object',
  name: 'definitionList',
  title: 'Definition list',
  description: 'Term + description rows — e.g. the hotel grades or the day-tour tiers.',
  fields: [
    defineField({
      name: 'items',
      title: 'Rows',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'definition',
          fields: [
            defineField({
              name: 'term',
              title: 'Term',
              type: 'internationalizedArrayString',
              validation: (Rule: any) => Rule.required(),
            }),
            defineField({
              name: 'description',
              title: 'Description',
              type: 'internationalizedArrayText',
              validation: (Rule: any) => Rule.required(),
            }),
            defineField({
              name: 'note',
              title: 'Second line (optional)',
              description: 'Small line under the term, e.g. "Wind-powered".',
              type: 'internationalizedArrayString',
            }),
            defineField({
              name: 'href',
              title: 'Links to (optional)',
              description: 'An in-page anchor such as #dahabiyas.',
              type: 'string',
              validation: (Rule: any) => Rule.regex(/^#[a-z0-9-]+$/i, { name: 'anchor' }),
            }),
          ],
          preview: {
            select: { term: 'term.0.value', desc: 'description.0.value' },
            prepare({ term, desc }: { term?: string; desc?: string }) {
              return { title: term || 'Definition', subtitle: desc };
            },
          },
        },
      ],
      validation: (Rule: any) => Rule.min(1),
    }),
  ],
  preview: {
    select: { items: 'items' },
    prepare({ items }: { items?: unknown[] }) {
      const n = Array.isArray(items) ? items.length : 0;
      return { title: `Definition list — ${n} row${n === 1 ? '' : 's'}` };
    },
  },
};

export const CONCIERGE_NOTE_BLOCK = {
  type: 'object',
  name: 'conciergeNote',
  title: 'Concierge note',
  description: 'A short first-person aside in the concierge voice. Gold-ruled italic aside.',
  fields: [
    defineField({
      name: 'body',
      title: 'Note',
      type: 'array',
      of: [
        {
          type: 'block',
          styles: [{ title: 'Paragraph', value: 'normal' }],
          marks: {
            decorators: [
              { title: 'Bold', value: 'strong' },
              { title: 'Italic', value: 'em' },
            ],
            annotations: [],
          },
        },
      ],
      validation: (Rule: any) => Rule.required(),
    }),
  ],
};

/**
 * Our promises to guests. Stores only which promises to show; the wording lives
 * in src/data/commitments (owner-locked) and is rendered by components/Body.tsx.
 */
export const COMMITMENTS_BLOCK = {
  type: 'object',
  name: 'commitments',
  title: 'What we promise',
  description: 'Shows our confirmed promises in the page language. Choose which ones; the wording is fixed.',
  fields: [
    defineField({
      name: 'keys',
      title: 'Promises to show',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Price does not go up', value: 'price_promise' },
          { title: 'Shopping stops and commission', value: 'shopping_stops' },
          { title: 'Someone to call', value: 'escalation_contact' },
          { title: 'Change of ship', value: 'cruise_vessel_substitution' },
        ],
      },
      validation: (Rule: any) => Rule.required().min(1).unique(),
    }),
  ],
  preview: {
    select: { keys: 'keys' },
    prepare({ keys }: any) {
      const n = Array.isArray(keys) ? keys.length : 0;
      return { title: `What we promise: ${n} promise${n === 1 ? '' : 's'}` };
    },
  },
};

/** Convenience: the standard archive-essay extra block set. */
export const ARCHIVE_ESSAY_EXTRA_BLOCKS = [DEFINITION_LIST_BLOCK, CONCIERGE_NOTE_BLOCK];

/**
 * A trip's price per person at a few group sizes, read live from the tour so
 * an article never carries a typed price. Rendered by components/TourPriceTable.tsx.
 */
export const TOUR_PRICE_TABLE_BLOCK = {
  type: 'object',
  name: 'tourPriceTable',
  title: 'Trip price table',
  description: 'Shows the current price per person for the group sizes you list. Prices come from the trip itself.',
  fields: [
    defineField({
      name: 'tour',
      title: 'Trip',
      type: 'reference',
      to: [{ type: 'tour' }],
      validation: (Rule: any) => Rule.required(),
    }),
    defineField({
      name: 'adults',
      title: 'Numbers of adults to show',
      type: 'array',
      of: [{ type: 'number' }],
      validation: (Rule: any) => Rule.required().min(1).unique(),
    }),
  ],
  preview: {
    select: { title: 'tour.title.0.value' },
    prepare({ title }: { title?: string }) {
      return { title: `Price table: ${title ?? 'choose a trip'}` };
    },
  },
};
