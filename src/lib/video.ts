import { youtubeIdOf } from './youtubeId';

export type PageVideoData = {
  url?: string | null;
  title?: string | null;
  uploadDate?: string | null;
  durationSeconds?: number | null;
} | null | undefined;

/** GROQ projection: own-language link, else the English one; title is own-language only. */
export const videoProjection = (locale: string, field = 'video') => `"video": ${field}{
      "url": coalesce(url[_key=="${locale}"][0].value, url[_key=="en"][0].value),
      "title": title[_key=="${locale}"][0].value,
      uploadDate,
      durationSeconds
    }`;

export function videoId(video: PageVideoData): string | null {
  return youtubeIdOf(video?.url);
}

const isoDuration = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${sec || (!h && !m) ? `${sec}S` : ''}`;
};

/** VideoObject for Google. Needs a publish date, so none without one. */
export function videoSchema(video: PageVideoData, name: string, description: string | null | undefined) {
  const id = videoId(video);
  if (!id || !video?.uploadDate) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name,
    description: description || name,
    thumbnailUrl: [`https://i.ytimg.com/vi/${id}/hqdefault.jpg`],
    uploadDate: video.uploadDate,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    contentUrl: `https://www.youtube.com/watch?v=${id}`,
    ...(video.durationSeconds && video.durationSeconds > 0 ? { duration: isoDuration(Math.round(video.durationSeconds)) } : {}),
  };
}
