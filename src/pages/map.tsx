import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CountryPanel } from '../components/country-panel';
import { CountrySearch } from '../components/country-search';
import { TripFormSheet } from '../components/trip-form';
import { Alert } from '../components/ui';
import { WorldMap } from '../components/world-map';
import { useApi } from '../lib/hooks';
import type { Trip } from '../lib/types';
import { useCountries } from '../lib/use-countries';

/** Home screen: my world. Click a country (or search for it) to mark it and see what's there. */
export function MapPage() {
  const navigate = useNavigate();
  const countries = useCountries();
  const trips = useApi<Trip[]>('/trips?limit=100');
  // /map?country=PT opens that country (e.g. from a passport stamp).
  const [params] = useSearchParams();
  const fromLink = /^[A-Z]{2}$/.test(params.get('country') ?? '') ? params.get('country') : null;
  const [selected, setSelected] = useState<string | null>(fromLink);
  const [focus, setFocus] = useState<string | null>(fromLink);
  const [planning, setPlanning] = useState<string | null>(null);
  useEffect(() => { document.title = 'My world · Wanderly'; }, []);

  const visited = countries.countries.filter((c) => c.status === 'visited').length;
  const wishlist = countries.countries.filter((c) => c.status === 'wishlist').length;
  const saved = selected ? countries.countries.find((c) => c.country_code === selected) : undefined;

  return (
    <main className="map-page">
      <WorldMap statuses={countries.statuses} selected={selected} focus={focus} height="100%" onSelect={(code) => setSelected(code)} />

      <div className="map-top">
        <CountrySearch statuses={countries.statuses} onPick={(code) => { setSelected(code); setFocus(code); }} />
        <Link to="/passport" className="map-stats" aria-label={`${visited} visited, ${wishlist} want to go. Open my passport`}>
          <span className="legend"><i className="dot visited" /> {visited} visited</span>
          <span className="legend"><i className="dot wishlist" /> {wishlist} want to go</span>
        </Link>
      </div>

      {countries.error ? <div className="map-bottom"><Alert error>{countries.error.message}</Alert></div> : null}

      {selected ? (
        <CountryPanel
          key={selected}
          code={selected}
          saved={saved}
          trips={trips.data ?? []}
          busy={countries.saving === selected}
          onToggle={(status) => countries.toggle(selected, status)}
          onRemove={async () => { if (saved) await countries.toggle(selected, saved.status); }}
          onPlanTrip={setPlanning}
          onClose={() => setSelected(null)}
        />
      ) : null}

      {planning ? (
        <TripFormSheet destination={planning} onClose={() => setPlanning(null)} onSaved={(trip) => navigate(`/trips/${trip.id}`)} />
      ) : null}
    </main>
  );
}
