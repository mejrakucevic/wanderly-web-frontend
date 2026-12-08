import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { TripFormSheet } from '../components/trip-form';
import { BackButton, Button, DataStatus, EmptyState, SectionHeader } from '../components/ui';
import { countryFlag, countryName } from '../lib/countries';
import { useApi } from '../lib/hooks';
import type { ExplorePlace } from '../lib/types';
import { Hero, WeatherCard } from './explore-country';

/** A featured destination: photo, weather, text, "Plan a trip" and "Explore {country}". */
export function ExplorePlacePage() {
  const { title = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const country = /^[A-Z]{2}$/.test(params.get('country') ?? '') ? params.get('country') as string : null;
  const place = useApi<ExplorePlace>(title ? `/explore/places/${encodeURIComponent(title)}` : null);
  const [planning, setPlanning] = useState(false);
  const data = place.data;
  useEffect(() => { document.title = `${data?.title ?? title} · Explore · Wanderly`; }, [data?.title, title]);

  return (
    <main className="screen">
      <div className="content">
        <BackButton fallback="/explore" />
        {!data ? (
          place.error ? <EmptyState icon="explore" title="Nothing found" description={place.error.message} /> : <DataStatus loading error={null} />
        ) : (
          <>
            <Hero image={data.image} eyebrow={country ? `${countryFlag(country)} ${countryName(country)}` : 'Destination'} title={data.title} subtitle={data.description} />
            {data.weather ? <WeatherCard weather={data.weather} where={data.title} /> : null}
            {data.extract ? (
              <section className="stack">
                <SectionHeader title="About" />
                <p className="about-text">{data.extract}</p>
                {data.url ? <a href={data.url} target="_blank" rel="noreferrer" className="small-bold">Read more on Wikipedia</a> : null}
              </section>
            ) : null}
            <Button icon="add" onClick={() => setPlanning(true)}>Plan a trip to {data.title}</Button>
            {country ? <Button variant="secondary" icon="explore" onClick={() => navigate(`/explore/countries/${country}`)}>Explore {countryName(country)}</Button> : null}
            <p className="small muted credit">Sources: {data.sources.join(', ')}</p>
          </>
        )}
      </div>
      {planning && data ? (
        <TripFormSheet destination={country ? `${data.title}, ${countryName(country)}` : data.title} onClose={() => setPlanning(false)} onSaved={(trip) => navigate(`/trips/${trip.id}`)} />
      ) : null}
    </main>
  );
}
