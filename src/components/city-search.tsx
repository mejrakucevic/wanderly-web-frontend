import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api';
import { countryName, countryPosition } from '../lib/countries';
import type { City, CityResult } from '../lib/types';
import { Alert, Icon, Segmented, Sheet, Spinner } from './ui';

const STATUSES = [
  { value: 'visited', label: 'Been there' },
  { value: 'wishlist', label: 'Want to go' },
] as const;

type Props = {
  country: string;
  mine: City[];
  onAdd: (place: CityResult, status: City['status']) => Promise<void>;
  onClose: () => void;
};

/** "Add a city in {country}": search cities and towns there (OpenStreetMap), then add one. */
export function CitySearchSheet({ country, mine, onAdd, onClose }: Props) {
  const name = countryName(country);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<City['status']>('visited');
  const [found, setFound] = useState<{ key: string; places: CityResult[]; error: string | null } | null>(null);
  // The text the user pressed Enter on: searched at once, and the backend may use its backup search.
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const text = query.trim();
  const forced = submitted !== null && submitted === text;
  const key = `${text}|${forced}`;

  // Wait until typing pauses; ranked near the capital, only in this country.
  useEffect(() => {
    if (text.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const capital = countryPosition(country);
      const near = capital ? `&lat=${capital.latitude}&lon=${capital.longitude}` : '';
      api<CityResult[]>(`/places/search?q=${encodeURIComponent(text)}&country=${country}${near}${forced ? '&submit=1' : ''}`, { signal: controller.signal })
        .then((places) => setFound({ key, places, error: null }))
        .catch((cause: Error) => { if (cause.name !== 'AbortError') setFound({ key, places: [], error: cause.message }); });
    }, forced ? 0 : 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [text, country, forced, key]);

  const current = found?.key === key ? found : null;
  const searching = text.length >= 2 && !current;
  const listed = new Set(mine.map((c) => c.place_id));

  async function add(place: CityResult) {
    setAdding(place.place_id);
    setError(null);
    try {
      await onAdd(place, status);
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
      setAdding(null);
    }
  }

  return (
    <Sheet title={`Add a city in ${name}`} onClose={onClose}>
      <Segmented segments={STATUSES} value={status} onChange={setStatus} />
      <label className="search">
        <Icon name="search" size={18} className="muted" />
        <input type="search" aria-label={`Search cities in ${name}`} placeholder={`Search cities in ${name}`} value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && text.length >= 2) { e.preventDefault(); setSubmitted(text); } }} />
        {searching ? <Spinner /> : null}
      </label>
      {current?.error ? <Alert error>{current.error}</Alert> : null}
      {current && !current.error && current.places.length === 0 ? <p className="small muted">No cities or towns in {name} match “{text}”.</p> : null}
      {current?.places.length ? (
        <div className="card" style={{ gap: 0, paddingBlock: 6 }}>
          {current.places.map((place) => (
            <button key={place.place_id} type="button" className="list-row" disabled={adding !== null || listed.has(place.place_id)} onClick={() => void add(place)}>
              <Icon name="location_on" size={22} className={status === 'visited' ? 'visited-text' : 'wishlist-text'} />
              <span className="flex">
                <span className="list-title">{place.name}</span>
                {place.region ? <span className="small muted"> · {place.region}</span> : null}
              </span>
              {listed.has(place.place_id) ? <span className="small muted">On your list</span> : adding === place.place_id ? <Spinner /> : <Icon name="add" size={20} className="primary-text" />}
            </button>
          ))}
        </div>
      ) : null}
      <Alert error>{error}</Alert>
      <p className="small muted credit">Places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></p>
    </Sheet>
  );
}
