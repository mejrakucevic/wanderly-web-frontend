import { Icon } from './ui';

// Placeholder covers until photo uploads exist. Each trip keeps the same color (same list as the app).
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

export function TripCover({ id, destination, height = 120, label }: { id: string; destination: string; height?: number; label?: string }) {
  const cover = coverFor(id);
  return (
    <div className="cover" style={{ height, background: cover.background, color: cover.text }} aria-hidden="true">
      <div className="circle big" style={{ background: cover.shape }} />
      <div className="circle little" style={{ background: cover.shape }} />
      <div className="where"><Icon name="location_on" size={18} /><span className="clamp-1">{destination}</span></div>
      {label ? <span className="badge">{label}</span> : null}
    </div>
  );
}
