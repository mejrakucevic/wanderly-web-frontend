import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CountrySearch } from '../components/country-search';
import { Alert, Button, Icon, IconButton } from '../components/ui';
import { WorldMap } from '../components/world-map';
import { errorMessage } from '../lib/api';
import { CONTINENTS, continentOf, countryFlag, countryName, isCountedCountry, WORLD_COUNTRY_COUNT } from '../lib/countries';
import { formatDateRange } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { Trip } from '../lib/types';
import { useCountries } from '../lib/use-countries';

/** Home screen: my world. Click a country to mark it as visited or on my wishlist. */
export function MapPage() {
  const countries = useCountries();
  const trips = useApi<Trip[]>('/trips?limit=100');
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { document.title = 'My world · Wanderly'; }, []);

  const visited = countries.countries.filter((c) => c.status === 'visited' && isCountedCountry(c.country_code)).length;
  const wishlist = countries.countries.filter((c) => c.status === 'wishlist').length;
  const status = selected ? countries.statuses[selected] : undefined;
  const name = selected ? countryName(selected) : '';
  const continent = selected ? continentOf(selected) : null;
  // Trips whose destination mentions the country, e.g. "Lisbon, Portugal".
  const tripsHere = selected ? (trips.data ?? []).filter((t) => t.destination.toLowerCase().includes(name.toLowerCase())) : [];

  async function mark(next: 'visited' | 'wishlist') {
    if (!selected) return;
    setError(null);
    try {
      await countries.toggle(selected, next);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <main className="map-page">
      <WorldMap statuses={countries.statuses} selected={selected} focus={focus} height="100%"
        onSelect={(code) => { setSelected(code); setError(null); }} />

      <div className="map-top">
        <CountrySearch statuses={countries.statuses} onPick={(code) => { setSelected(code); setFocus(code); }} />
        <Link to="/passport" className="map-stats" aria-label="Open my passport">
          <span><strong>{visited}</strong> / {WORLD_COUNTRY_COUNT} countries</span>
          <span className="legend"><i className="dot visited" /> Been there · {visited}</span>
          <span className="legend"><i className="dot wishlist" /> Want to go · {wishlist}</span>
        </Link>
      </div>

      {countries.error ? <div className="map-bottom"><Alert error>{countries.error.message}</Alert></div> : null}

      {selected ? (
        <section className="map-bottom country-panel" aria-label={name}>
          <div className="row">
            <span className="flag big">{countryFlag(selected)}</span>
            <div className="flex">
              <h2>{name}</h2>
              <span className="small muted">
                {continent ? CONTINENTS[continent].name : 'Territory · not counted in the 195'}
                {status ? ` · ${status === 'visited' ? 'You’ve been here' : 'On your wishlist'}` : ''}
              </span>
            </div>
            <IconButton icon="close" label="Close" onClick={() => setSelected(null)} />
          </div>
          <div className="grid-2">
            <Button variant={status === 'visited' ? 'primary' : 'secondary'} icon={status === 'visited' ? 'check_circle' : 'check'}
              loading={countries.saving === selected} onClick={() => void mark('visited')} aria-pressed={status === 'visited'}>
              {status === 'visited' ? 'Been there' : 'I’ve been here'}
            </Button>
            <Button variant="secondary" className={status === 'wishlist' ? 'wish-on' : ''} icon="favorite"
              disabled={countries.saving === selected} onClick={() => void mark('wishlist')} aria-pressed={status === 'wishlist'}>
              {status === 'wishlist' ? 'On my wishlist' : 'Want to go'}
            </Button>
          </div>
          {status ? <p className="small muted">Tap the highlighted button again to remove {name} from your lists.</p> : null}
          {tripsHere.length ? (
            <div className="stack-sm">
              <span className="small-bold">Your trips here</span>
              {tripsHere.map((trip) => (
                <Link key={trip.id} to={`/trips/${trip.id}`} className="trip-link">
                  <Icon name="luggage" size={18} /> <span className="flex">{trip.title}</span>
                  <span className="small muted">{formatDateRange(trip.start_date, trip.end_date)}</span>
                </Link>
              ))}
            </div>
          ) : null}
          <Alert error>{error}</Alert>
        </section>
      ) : null}
    </main>
  );
}

