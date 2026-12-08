import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '../components/card';
import { CountrySearch } from '../components/country-search';
import { Button, DataStatus, Screen, SectionHeader } from '../components/ui';
import { countryFlag, countryName } from '../lib/countries';
import { formatDate } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { Destination, Featured, Holiday } from '../lib/types';
import { useCountries } from '../lib/use-countries';

/** Discover places: featured destinations, travel themes, your wishlist and its holidays (like the app). */
export function ExplorePage() {
  const navigate = useNavigate();
  const featured = useApi<Featured>('/explore/featured');
  const countries = useCountries();
  const [themeId, setThemeId] = useState<string | null>(null);
  useEffect(() => { document.title = 'Explore · Wanderly'; }, []);

  const wishlist = countries.countries.filter((c) => c.status === 'wishlist').map((c) => c.country_code);
  const holidays = useApi<Holiday[]>(wishlist.length ? `/explore/holidays?countries=${wishlist.slice(0, 10).join(',')}&days=120` : null);
  const destinations = featured.data?.destinations ?? [];
  const shown = themeId ? destinations.filter((d) => d.theme === themeId) : destinations;
  const placeLink = (d: Destination) => `/explore/places/${encodeURIComponent(d.title)}?country=${d.country_code}`;

  return (
    <Screen eyebrow="Discover" title="Explore">
      <CountrySearch statuses={countries.statuses} onPick={(code) => navigate(`/explore/countries/${code}`)} />
      <DataStatus loading={featured.loading && !featured.data} error={featured.error} onRetry={featured.reload} />

      <section className="stack">
        <SectionHeader title="Featured destinations" />
        <div className="carousel" role="list">
          {shown.slice(0, 8).map((destination, index) => (
            <Link key={destination.title} to={placeLink(destination)} className="hero-card stagger" role="listitem" style={{ '--i': index } as React.CSSProperties}
              aria-label={`${destination.name}, ${countryName(destination.country_code)}`}>
              {destination.image ? <img src={destination.image} alt="" loading="lazy" /> : null}
              <span className="shade" />
              <span className="hero-rank">{index + 1}</span>
              <span className="hero-text">
                <strong>{destination.name}</strong>
                <span>{countryFlag(destination.country_code)} {countryName(destination.country_code)}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {featured.data ? (
        <section className="stack">
          <SectionHeader title="Discover by travel theme" />
          <div className="chips wrap" role="group" aria-label="Travel themes">
            {featured.data.themes.map((t) => (
              <button key={t.id} type="button" className="chip theme-chip" aria-pressed={themeId === t.id} onClick={() => setThemeId(themeId === t.id ? null : t.id)}>
                <span aria-hidden="true">{t.emoji}</span> {t.label}
              </button>
            ))}
          </div>
          {themeId ? (
            <div className="destination-grid">
              {shown.map((destination, index) => (
                <Link key={destination.title} to={placeLink(destination)} className="destination-tile stagger" style={{ '--i': index } as React.CSSProperties}>
                  <span className="tile-photo">
                    {destination.image ? <img src={destination.image} alt="" loading="lazy" /> : null}
                    <span className="shade" />
                    <strong>{destination.name}</strong>
                  </span>
                  <span className="small muted clamp-1">{countryFlag(destination.country_code)} {countryName(destination.country_code)}</span>
                </Link>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="stack">
        <SectionHeader title="Countries you want to visit" />
        {wishlist.length === 0 ? (
          <p className="muted">Mark countries as “Want to go” on the map and they’ll appear here with their holidays and weather.</p>
        ) : (
          <div className="carousel">
            {wishlist.map((code) => (
              <Link key={code} to={`/explore/countries/${code}`} className="country-chip">
                <span className="flag big">{countryFlag(code)}</span>
                <span className="small-bold clamp-1">{countryName(code)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {holidays.data && holidays.data.length > 0 ? (
        <section className="stack">
          <SectionHeader title="Coming up in your wishlist" />
          <Card style={{ gap: 0, paddingBlock: 8 }}>
            {holidays.data.slice(0, 8).map((h) => (
              <Link key={`${h.country_code}-${h.date}-${h.name}`} to={`/explore/countries/${h.country_code}`} className="list-row holiday-row">
                <span className="flag big">{countryFlag(h.country_code)}</span>
                <span className="flex">
                  <span className="list-title">{h.name}</span>
                  <span className="small muted"> · {countryName(h.country_code)}</span>
                </span>
                <span className="small-bold primary-text">{formatDate(h.date, { day: 'numeric', month: 'short' })}</span>
              </Link>
            ))}
          </Card>
        </section>
      ) : null}

      {featured.error ? <Button variant="secondary" onClick={featured.reload}>Try again</Button> : null}
      <p className="small muted credit">Photos and text: Wikipedia · Holidays: Nager.Date</p>
    </Screen>
  );
}
