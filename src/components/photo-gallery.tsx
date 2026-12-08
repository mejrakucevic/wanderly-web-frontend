import { useRef, useState } from 'react';
import { fileUrl } from '../lib/api';
import type { DiaryPhoto } from '../lib/types';
import { IconButton } from './ui';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** An entry's photos, one at a time: swipe or scroll sideways, or use the arrows. */
export function PhotoGallery({ photos }: { photos: DiaryPhoto[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = photos.length > 1;

  function go(to: number) {
    const el = strip.current;
    if (!el) return;
    el.scrollTo({ left: to * el.clientWidth, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  return (
    <section className="gallery" aria-label="Photos" aria-roledescription="carousel">
      <div className="gallery-frame">
        <div ref={strip} className="gallery-strip" tabIndex={0}
          onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / Math.max(1, event.currentTarget.clientWidth)))}>
          {photos.map((photo, i) => {
            const url = fileUrl(photo.url);
            return (
              <div key={photo.id} className="gallery-slide" aria-roledescription="slide" aria-label={`Photo ${i + 1} of ${photos.length}`}>
                {url ? <a href={url} target="_blank" rel="noreferrer" title="Open full size"><img src={url} alt="" loading={i ? 'lazy' : 'eager'} /></a> : null}
              </div>
            );
          })}
        </div>
        {many && index > 0 ? <div className="gallery-arrow prev"><IconButton icon="chevron_left" label="Previous photo" small onClick={() => go(index - 1)} /></div> : null}
        {many && index < photos.length - 1 ? <div className="gallery-arrow next"><IconButton icon="chevron_right" label="Next photo" small onClick={() => go(index + 1)} /></div> : null}
      </div>
      {many ? <span className="small muted" aria-live="polite">{index + 1} of {photos.length} photos · swipe or use the arrows to see more</span> : null}
    </section>
  );
}
