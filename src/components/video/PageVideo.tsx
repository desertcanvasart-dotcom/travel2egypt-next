import { getTranslations } from 'next-intl/server';
import { JsonLd } from '@/components/JsonLd';
import { urlFor } from '@/sanity/lib/image';
import { videoId, videoSchema, type PageVideoData } from '@/lib/video';
import { VideoSlot } from './VideoSlot';

/** Optional page video for tour and guide pages. Renders nothing when none is set. */
export async function PageVideo({
  video,
  pageTitle,
  description,
  image,
}: {
  video: PageVideoData;
  pageTitle: string;
  description?: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  image?: any;
}) {
  const id = videoId(video);
  if (!id) return null;
  const t = await getTranslations('video');
  const title = video?.title || pageTitle;
  const poster = image?.asset ? urlFor(image).width(1280).height(720).quality(70).auto('format').url() : null;
  const schema = videoSchema(video, title, description);
  return (
    <>
      {schema && <JsonLd data={schema} />}
      <VideoSlot id={id} title={title} poster={poster} playLabel={t('play', { title })} note={t('note')} />
    </>
  );
}
