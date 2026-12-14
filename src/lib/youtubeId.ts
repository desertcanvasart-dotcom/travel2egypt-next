/** The 11-character id from a YouTube watch, share, shorts or embed link. */
export function youtubeIdOf(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const m = url.trim().match(
    /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$/,
  );
  return m ? m[1] : null;
}
