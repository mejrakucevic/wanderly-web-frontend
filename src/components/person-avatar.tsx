import { fileUrl } from '../lib/api';

/** Someone's profile photo, or the first letter of their name on violet. */
export function PersonAvatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  const photo = fileUrl(url);
  const initial = (name.replace(/^@/, '').trim()[0] ?? '?').toUpperCase();
  return (
    <span className="person-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }} aria-hidden="true">
      {photo ? <img src={photo} alt="" /> : initial}
    </span>
  );
}
