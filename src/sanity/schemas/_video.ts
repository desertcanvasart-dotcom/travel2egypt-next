import { defineField } from 'sanity';
import { youtubeIdOf } from '../../lib/youtubeId';

/**
 * Optional page video (traffic audit step 5, 14 Dec 2026). One YouTube link
 * per language; a language without its own link shows the English one.
 * `localized: false` is for blog articles, which are one document per
 * language, so the link and title are plain text. The
 * page loads nothing from YouTube until the visitor presses play.
 */
export function videoField({
  group,
  localized = true,
  name = 'video',
  title = 'Video',
  description = 'Optional. Shown near the top of the page, under the photo. Nothing loads from YouTube until the visitor presses play.',
}: { group?: string; localized?: boolean; name?: string; title?: string; description?: string } = {}) {
  const str = localized ? 'internationalizedArrayString' : 'string';
  return defineField({
    name,
    title,
    type: 'object',
    group,
    description,
    options: { collapsible: true, collapsed: true },
    fields: [
      defineField({
        name: 'url',
        title: 'YouTube link',
        type: str,
        description: localized
          ? 'Paste the YouTube link. English is used for every language that has no link of its own.'
          : 'Paste the YouTube link. It shows on this article only; set it on each language version that should carry it.',
        validation: (r) =>
          r.custom((v: Array<{ value?: string }> | string | undefined) => {
            const rows = typeof v === 'string' ? [{ value: v }] : (v ?? []);
            const bad = rows.find((x) => x?.value && !youtubeIdOf(x.value));
            return bad ? 'Not a YouTube video link' : true;
          }),
      }),
      defineField({
        name: 'title',
        title: 'Video title',
        type: str,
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
