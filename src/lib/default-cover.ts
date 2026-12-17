import { useEffect, useState } from 'react';
import { api } from './api';

/** A photo for a trip without its own cover (GET /api/explore/cover): the city, else the capital. */
export type DefaultCover = { image: string; title: string; url: string | null; kind: 'destination' | 'capital'; country_code?: string | null };

// One request per destination for the whole visit; a failed one may be tried again later.
const covers = new Map<string, Promise<DefaultCover | null>>();

function load(destination: string) {
  const key = destination.trim().toLowerCase();
  let pending = covers.get(key);
  if (!pending) {
    pending = api<DefaultCover | { image: null }>(`/explore/cover?destination=${encodeURIComponent(destination.trim())}`)
      .then((found) => (found.image ? (found as DefaultCover) : null))
      .catch(() => { covers.delete(key); return null; });
    covers.set(key, pending);
  }
  return pending;
}

/** The default cover for a destination, or null while it loads, when there is none, or when `skip`. */
export function useDefaultCover(destination: string, skip = false) {
  const [state, setState] = useState<{ destination: string; cover: DefaultCover | null }>({ destination: '', cover: null });
  useEffect(() => {
    if (skip || !destination.trim()) return;
    let active = true;
    void load(destination).then((cover) => { if (active) setState({ destination, cover }); });
    return () => { active = false; };
  }, [destination, skip]);
  return !skip && state.destination === destination ? state.cover : null;
}
