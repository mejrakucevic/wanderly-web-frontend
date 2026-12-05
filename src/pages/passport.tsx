import { Link } from 'react-router-dom';
import { Card } from '../components/card';
import { DataStatus, EmptyState, Icon, ProgressBar, Screen, SectionHeader } from '../components/ui';
import { WorldMap } from '../components/world-map';
import { continentOf, continentProgress, countryFlag, countryName, isCountedCountry, WORLD_COUNTRY_COUNT } from '../lib/countries';
import { formatDate, tripPhase } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { Country, Trip } from '../lib/types';
import { useCountries } from '../lib/use-countries';

/** My travel passport: how much of the world I've seen, by continent, and my countries. */
export function PassportPage() {
  const countries = useCountries();
  const trips = useApi<Trip[]>('/trips?limit=100');
  const visited = countries.countries.filter((c) => c.status === 'visited');
  const wishlist = countries.countries.filter((c) => c.status === 'wishlist');
  const counted = visited.filter((c) => isCountedCountry(c.country_code));
  const territories = visited.length - counted.length;
  const percent = Math.round((counted.length / WORLD_COUNTRY_COUNT) * 100);
  const continents = continentProgress(counted.map((c) => c.country_code));
  const continentsSeen = continents.filter((c) => c.visited > 0).length;
  const tripsDone = (trips.data ?? []).filter((t) => tripPhase(t) === 'past').length;
  const byName = (a: Country, b: Country) => countryName(a.country_code).localeCompare(countryName(b.country_code));

  return (
    <Screen eyebrow="Your travel story" title="Passport" action={<Link to="/map" className="icon-btn" aria-label="Open the map" title="Open the map"><Icon name="public" size={22} /></Link>}>
      <DataStatus loading={countries.loading && !countries.data} error={countries.error} onRetry={countries.reload} />
      <Card style={{ padding: 0 }}>
        <WorldMap statuses={countries.statuses} interactive={false} height={260} />
      </Card>

      <Card style={{ padding: 24, gap: 16 }}>
        <span className="small-bold primary-text">In total</span>
        <div className="passport-numbers">
          <div>
            <strong className="big-number">{counted.length}<span> / {WORLD_COUNTRY_COUNT}</span></strong>
            <span className="muted">countries</span>
          </div>
          <div>
            <strong className="big-number">{percent}<span>%</span></strong>
            <span className="muted">of the world</span>
          </div>
        </div>
        <ProgressBar value={counted.length / WORLD_COUNTRY_COUNT} label={`${percent} percent of the world`} />
        <span className="small muted">
          Out of 195 countries (193 UN members, Vatican City and Palestine)
          {territories > 0 ? `, plus ${territories} other territor${territories === 1 ? 'y' : 'ies'}` : ''}.
        </span>
      </Card>

      <div className="stats">
        <div className="stat"><strong>{continentsSeen}</strong><span className="small">of 6 continents</span></div>
        <div className="stat"><strong>{wishlist.length}</strong><span className="small">on my wishlist</span></div>
        <div className="stat"><strong>{trips.data ? tripsDone : '—'}</strong><span className="small">trips completed</span></div>
      </div>

      <section className="stack">
        <SectionHeader title="Continents" />
        <Card style={{ gap: 14 }}>
          {continents.map((c) => (
            <div key={c.id} className="continent-row">
              <span className="continent-name">{c.name}</span>
              <div className="flex"><ProgressBar value={c.visited / c.total} label={`${c.name}: ${c.visited} of ${c.total}`} /></div>
              <span className="small muted continent-count">{c.visited}/{c.total}</span>
              <span className="small-bold continent-percent">{Math.round((c.visited / c.total) * 100)}%</span>
            </div>
          ))}
        </Card>
      </section>

      <section className="stack">
        <SectionHeader title="My countries" detail={visited.length ? `${visited.length} visited` : undefined}
          action={<Link to="/map" className="btn small secondary">Add on the map</Link>} />
        {countries.data && visited.length === 0 ? (
          <EmptyState icon="public" title="Where have you been?" description="Open the map and click the countries you’ve visited. They will fill in here." />
        ) : (
          <Card style={{ gap: 0, paddingBlock: 8 }}>
            {[...visited].sort(byName).map((c) => (
              <div key={c.id} className="list-row">
                <span className="flag big">{countryFlag(c.country_code)}</span>
                <div className="flex">
                  <div>{countryName(c.country_code)}</div>
                  <div className="small muted">
                    {continentOf(c.country_code) ? null : 'Territory · '}
                    {c.visited_at ? `Visited ${formatDate(c.visited_at, { month: 'long', year: 'numeric' })}` : `Added ${formatDate(c.created_at?.slice(0, 10) ?? '')}`}
                  </div>
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>

      {wishlist.length ? (
        <section className="stack">
          <SectionHeader title="Want to go" detail={`${wishlist.length} on the wishlist`} />
          <div className="tiles">
            {[...wishlist].sort(byName).map((c) => (
              <span key={c.id} className="tile row-sm"><span className="flag">{countryFlag(c.country_code)}</span>{countryName(c.country_code)}</span>
            ))}
          </div>
        </section>
      ) : null}
    </Screen>
  );
}
