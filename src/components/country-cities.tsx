import { useState } from 'react';
import { errorMessage } from '../lib/api';
import { countryName } from '../lib/countries';
import type { City } from '../lib/types';
import { Alert, Icon } from './ui';

/** The "Cities" part of the country panel: my cities there, each with a small menu, and "Add a city". */
export function CountryCities({ country, cities, busy, onSetStatus, onRemove, onAdd }: {
  country: string;
  cities: City[];
  busy: string | null;
  onSetStatus: (id: string, status: City['status']) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onAdd: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const here = cities.filter((c) => c.country_code === country).sort((a, b) => a.name.localeCompare(b.name));

  async function run(action: () => Promise<void>) {
    setOpen(null);
    setError(null);
    try { await action(); } catch (cause) { setError(errorMessage(cause)); }
  }

  return (
    <div className="stack-sm">
      <span className="small-bold muted caps">Cities{here.length ? ` · ${here.length}` : ''}</span>
      {here.map((city) => (
        <div key={city.id} className="city-row-wrap">
          <button type="button" className="city-row" aria-expanded={open === city.id} disabled={busy === city.id}
            aria-label={`${city.name}, ${city.status === 'visited' ? 'visited' : 'want to go'}. Options`}
            onClick={() => setOpen(open === city.id ? null : city.id)}>
            <Icon name={city.status === 'visited' ? 'check' : 'favorite'} size={18} className={city.status === 'visited' ? 'visited-text' : 'wishlist-text'} />
            <span className="flex clamp-1">{city.name}</span>
            {city.region ? <span className="small muted clamp-1 city-region">{city.region}</span> : null}
          </button>
          {open === city.id ? (
            <div className="menu" role="menu">
              {city.status === 'visited'
                ? <button type="button" role="menuitem" onClick={() => void run(() => onSetStatus(city.id, 'wishlist'))}><Icon name="favorite" size={18} /> Move to “Want to go”</button>
                : <button type="button" role="menuitem" onClick={() => void run(() => onSetStatus(city.id, 'visited'))}><Icon name="check" size={18} /> I’ve been here</button>}
              <button type="button" role="menuitem" className="danger-text" onClick={() => void run(() => onRemove(city.id))}><Icon name="delete" size={18} /> Remove city</button>
            </div>
          ) : null}
        </div>
      ))}
      <button type="button" className="dashed-button" onClick={onAdd}><Icon name="add" size={20} /> Add a city in {countryName(country)}</button>
      <Alert error>{error}</Alert>
    </div>
  );
}
