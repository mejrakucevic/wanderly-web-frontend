import { useState, type ReactNode } from 'react';
import { fileUrl } from '../lib/api';
import { useDefaultCover } from '../lib/default-cover';
import { Icon } from './ui';

// Covers for trips without a photo. Each trip keeps the same color (same list as the app).
const COVERS = [
  { background: '#7C3AED', shape: '#9B6BF2', text: '#FFFFFF' },
  { background: '#4C1D95', shape: '#6D3BBE', text: '#FFF7FF' },
  { background: '#C084FC', shape: '#D7B0FD', text: '#2D193D' },
  { background: '#F4C095', shape: '#F8D7B9', text: '#2D193D' },
  { background: '#8E4A7A', shape: '#A86595', text: '#FFFFFF' },
] as const;

export function coverFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COVERS[hash % COVERS.length];
}

type Props = {
  id: string;
  destination: string;
  height?: number;
  label?: string;
  /** Signed link to the cover photo (`cover_url`); without one the colored cover is shown. */
  coverUrl?: string | null;
  /** Without a cover photo, show a photo of the destination (city, else capital) from Wikipedia. */
  destinationPhoto?: boolean;
  /** Show the "Photo: Wikipedia" credit for that photo (not inside links such as trip cards). */
  credit?: boolean;
  /** Drawn on top, e.g. the owner's "change cover" button. */
  children?: ReactNode;
};

/**
 * The trip's cover photo under a light shade. Without one: a photo of the destination when
 * `destinationPhoto` is set and one is found, else a colored cover with circles.
 */
export function TripCover({ id, destination, height = 120, label, coverUrl, destinationPhoto = false, credit = false, children }: Props) {
  const cover = coverFor(id);
  const own = fileUrl(coverUrl);
  const fallback = useDefaultCover(destination, !destinationPhoto || Boolean(own));
  const url = own ?? fallback?.image ?? null;
  // A broken or expired link falls back to the colored cover.
  const [failed, setFailed] = useState<string | null>(null);
  const photo = url && failed !== url ? url : null;
  return (
    <div className={`cover${photo ? ' has-photo' : ''}`} style={{ height, background: cover.background, color: photo ? '#FFFFFF' : cover.text }}>
      {photo ? (
        <>
          <img src={photo} alt="" className="cover-photo" onError={() => setFailed(photo)} />
          <div className="cover-shade" />
        </>
      ) : (
        <>
          <div className="circle big" style={{ background: cover.shape }} aria-hidden="true" />
          <div className="circle little" style={{ background: cover.shape }} aria-hidden="true" />
        </>
      )}
      <div className="where" aria-hidden="true"><Icon name="location_on" size={18} /><span className="clamp-1">{destination}</span></div>
      {label ? <span className="badge" aria-hidden="true">{label}</span> : null}
      {credit && photo && !own && fallback?.url ? (
        <a className="cover-credit" href={fallback.url} target="_blank" rel="noreferrer" title={`${fallback.title} on Wikipedia`}>Photo: Wikipedia</a>
      ) : null}
      {children}
    </div>
  );
}
