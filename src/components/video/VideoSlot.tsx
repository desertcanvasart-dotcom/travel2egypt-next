'use client';

import { useState } from 'react';
import '@/styles/video-slot.css';

/**
 * Click-to-load YouTube player. Before the click the page shows our own
 * photo and a play button, so nothing is requested from YouTube and no
 * cookie is set. After the click the player loads from youtube-nocookie.com.
 */
export function VideoSlot({
  id,
  title,
  poster,
  playLabel,
  note,
}: {
  id: string;
  title: string;
  poster: string | null;
  playLabel: string;
  note: string;
}) {
  const [on, setOn] = useState(false);
  return (
    <figure className="video-slot">
      <div className="video-slot__frame">
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" className="video-slot__play" onClick={() => setOn(true)} aria-label={playLabel}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {poster && <img src={poster} alt="" loading="lazy" decoding="async" />}
            <span className="video-slot__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            </span>
          </button>
        )}
      </div>
      <figcaption>
        <span className="video-slot__title">{title}</span>
        <span className="video-slot__note">{note}</span>
      </figcaption>
    </figure>
  );
}
