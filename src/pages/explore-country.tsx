import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card } from '../components/card';
import { TripFormSheet } from '../components/trip-form';
import { Alert, BackButton, Button, DataStatus, EmptyState, Icon, SectionHeader } from '../components/ui';
import { errorMessage } from '../lib/api';
import { countryFlag, countryName } from '../lib/countries';
import { formatDate } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { ExploreCountry, Weather } from '../lib/types';
import { useCountries } from '../lib/use-countries';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

/** A country in Explore: photo, facts, weather in the capital, holidays (Wikidata, Wikipedia, Open-Meteo, Nager.Date). */
export function ExploreCountryPage() {
  const { code = '' } = useParams();
  const upper = code.toUpperCase();
  const navigate = useNavigate();
  const country = useApi<ExploreCountry>(/^[A-Z]{2}$/.test(upper) ? `/explore/countries/${upper}` : null);
  const countries = useCountries();
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = countryName(upper);
  useEffect(() => { document.title = `${name} · Explore · Wanderly`; }, [name]);

  const status = countries.statuses[upper];
  const data = country.data;

  async function toggleWish() {
    setError(null);
    try { await countries.toggle(upper, 'wishlist'); } catch (cause) { setError(errorMessage(cause)); }
  }

  if (!data) {
    return (
      <main className="screen"><div className="content">
        <BackButton fallback="/explore" />
        {country.error ? <EmptyState icon="explore" title="Nothing found" description={country.error.message} /> : <DataStatus loading error={null} />}
      </div></main>
    );
  }

  return (
    <main className="screen">
      <div className="content">
        <BackButton fallback="/explore" />
        <Hero image={data.about?.image ?? null} eyebrow={`${countryFlag(upper)} Country`} title={name} subtitle={data.about?.description ?? null} />

        <div className="fact-tiles">
          <Fact icon="location_city" label="Capital" value={data.capital ?? '—'} />
          <Fact icon="groups" label="Population" value={data.population ? compact.format(data.population) : '—'} />
          <Fact icon="translate" label="Languages" value={data.languages.length ? data.languages.slice(0, 3).join(', ') : '—'} />
          <Fact icon="payments" label="Currency" value={data.currencies.length ? data.currencies.join(', ') : '—'} />
        </div>

        {data.weather ? <WeatherCard weather={data.weather} where={data.capital ?? name} /> : null}

        <div className="grid-2">
          <Button variant="secondary" className={status === 'wishlist' ? 'wish-on' : ''} icon="favorite" aria-pressed={status === 'wishlist'}
            disabled={status === 'visited' || countries.saving === upper} onClick={() => void toggleWish()}>
            {status === 'visited' ? 'You’ve been here' : status === 'wishlist' ? 'On your wishlist' : 'Want to go'}
          </Button>
          <Button variant="secondary" icon="map" onClick={() => navigate(`/map?country=${upper}`)}>Show on map</Button>
        </div>
        <Alert error>{error}</Alert>

        {data.about?.extract ? (
          <section className="stack">
            <SectionHeader title="About" />
            <p className="about-text">{data.about.extract}</p>
            {data.about.url ? <a href={data.about.url} target="_blank" rel="noreferrer" className="small-bold">Read more on Wikipedia</a> : null}
          </section>
        ) : null}

        {data.holidays.length ? (
          <section className="stack">
            <SectionHeader title="Public holidays" detail="Coming up" />
            <Card style={{ gap: 0, paddingBlock: 8 }}>
              {data.holidays.map((h) => (
                <div key={`${h.date}-${h.name}`} className="list-row">
                  <span className="date-chip"><strong>{formatDate(h.date, { day: 'numeric' })}</strong><span>{formatDate(h.date, { month: 'short' })}</span></span>
                  <span className="flex"><span className="list-title">{h.name}</span>{h.local_name !== h.name ? <span className="small muted"> · {h.local_name}</span> : null}</span>
                </div>
              ))}
            </Card>
          </section>
        ) : null}

        <Button icon="add" onClick={() => setPlanning(true)}>Plan a trip to {name}</Button>
        <p className="small muted credit">Sources: {data.sources.join(', ')}</p>
      </div>
      {planning ? <TripFormSheet destination={name} onClose={() => setPlanning(false)} onSaved={(trip) => navigate(`/trips/${trip.id}`)} /> : null}
    </main>
  );
}

export function Hero({ image, eyebrow, title, subtitle }: { image: string | null; eyebrow: string; title: string; subtitle: string | null }) {
  return (
    <header className="explore-hero">
      {image ? <img src={image} alt="" /> : null}
      <span className="shade" />
      <div className="explore-hero-text">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="title">{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
    </header>
  );
}

function Fact({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="fact">
      <Icon name={icon} size={20} />
      <span className="small muted">{label}</span>
      <span className="small-bold clamp-2">{value}</span>
    </div>
  );
}

export function WeatherCard({ weather, where }: { weather: Weather; where: string }) {
  const time = weather.local_time.slice(11, 16);
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <span className="weather-emoji" aria-hidden="true">{weather.emoji}</span>
      <div className="flex">
        <strong className="weather-temp">{weather.temperature_c}°C</strong>
        <div className="small muted">{weather.text} in {where}</div>
      </div>
      {time ? <div className="small muted" style={{ textAlign: 'right' }}><Icon name="schedule" size={16} /> {time}<br />local time</div> : null}
    </Card>
  );
}
