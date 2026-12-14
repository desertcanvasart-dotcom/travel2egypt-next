import { defineField } from 'sanity';
import { youtubeIdOf } from '../../lib/youtubeId';

/**
 * Optional page video (traffic audit step 5, 14 Dec 2026). One YouTube link
 * per language; a language without its own link shows the English one. The
 * page loads nothing from YouTube until the visitor presses play.
 */
export function videoField({ group }: { group?: string } = {}) {
  return defineField({
    name: 'video',
    title: 'Video',
    type: 'object',
    group,
    description:
      'Optional. Shown near the top of the page, under the photo. Nothing loads from YouTube until the visitor presses play.',
    options: { collapsible: true, collapsed: true },
    fields: [
      defineField({
        name: 'url',
        title: 'YouTube link',
        type: 'internationalizedArrayString',
        description:
          'Paste the YouTube link. English is used for every language that has no link of its own.',
        validation: (r) =>
          r.custom((rows: Array<{ value?: string }> | undefined) => {
            const bad = (rows ?? []).find((x) => x?.value && !youtubeIdOf(x.value));
            return bad ? 'Not a YouTube video link' : true;
          }),
      }),
      defineField({
        name: 'title',
        title: 'Video title',
        type: 'internationalizedArrayString',
        description: 'Optional. Empty = the page title.',
      }),
      defineField({
        name: 'uploadDate',
        title: 'Date published on YouTube',
        type: 'date',
        description: 'Needed for Google to list the video. Without it the video still plays.',
      }),
      defineField({
        name: 'durationSeconds',
        title: 'Length in seconds',
        type: 'number',
        description: 'Optional, for Google.',
        validation: (r) => r.integer().positive(),
      }),
    ],
  });
}
