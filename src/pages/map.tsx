import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CitySearchSheet } from '../components/city-search';
import { CountryCities } from '../components/country-cities';
import { CountryPanel } from '../components/country-panel';
import { CountrySearch } from '../components/country-search';
import { TripFormSheet } from '../components/trip-form';
import { Alert } from '../components/ui';
import { WorldMap } from '../components/world-map';
import { useApi } from '../lib/hooks';
import type { Trip } from '../lib/types';
import type { City, CityResult } from '../lib/types';
import { useCities } from '../lib/use-cities';
import { useCountries } from '../lib/use-countries';

/** Home screen: my world. Click a country (or search for it) to mark it and see what's there. */
export function MapPage() {
  const navigate = useNavigate();
  const countries = useCountries();
  const trips = useApi<Trip[]>('/trips?limit=100');
  const cities = useCities();
  const [addingCity, setAddingCity] = useState<string | null>(null);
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

  /** Adds a city; a visited city also marks its country as visited (like the app). */
  async function addCity(place: CityResult, status: City['status']) {
    await cities.add(place, status);
    const country = countries.countries.find((c) => c.country_code === place.country_code);
    if (status === 'visited' && country?.status !== 'visited') await countries.toggle(place.country_code, 'visited');
  }

  return (
    <main className="map-page">
      <WorldMap statuses={countries.statuses} selected={selected} focus={focus} height="100%" onSelect={(code) => setSelected(code)}
        dots={cities.cities} />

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
        >
          <CountryCities country={selected} cities={cities.cities} busy={cities.saving}
            onSetStatus={cities.setStatus} onRemove={cities.remove} onAdd={() => setAddingCity(selected)} />
        </CountryPanel>
      ) : null}

      {addingCity ? (
        <CitySearchSheet country={addingCity} mine={cities.cities} onAdd={addCity} onClose={() => setAddingCity(null)} />
      ) : null}

      {planning ? (
        <TripFormSheet destination={planning} onClose={() => setPlanning(null)} onSaved={(trip) => navigate(`/trips/${trip.id}`)} />
      ) : null}
    </main>
  );
}
