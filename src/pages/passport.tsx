import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '../components/card';
import { CountryStamp } from '../components/passport/country-stamp';
import { IdentityPage } from '../components/passport/identity-page';
import { PassportCover } from '../components/passport/passport-cover';
import { DataStatus, EmptyState, Icon, IconButton, ProgressBar, Screen, SectionHeader } from '../components/ui';
import { UserAvatar } from '../components/user-avatar';
import { WorldMap } from '../components/world-map';
import { useAuth } from '../lib/auth';
import { continentProgress, countryFlag, countryName, isCountedCountry, WORLD_COUNTRY_COUNT } from '../lib/countries';
import { useProfile } from '../lib/profile-store';
import type { Country } from '../lib/types';
import { useCities } from '../lib/use-cities';
import { useCountries } from '../lib/use-countries';

/** The page content starts appearing while the cover is still opening (same timing as the app). */
const CONTENT_DELAY = 450;
const PREVIEW_COUNT = 5;

/** My travel passport: data page, world map, totals, stamps, countries and continents. */
export function PassportPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const countries = useCountries();
  const cities = useCities();
  const { profile } = useProfile();
  const [shared, setShared] = useState<string | null>(null);

  const visited = countries.countries.filter((c) => c.status === 'visited' && isCountedCountry(c.country_code));
  const wishlist = countries.countries.filter((c) => c.status === 'wishlist');
  const byName = (a: Country, b: Country) => countryName(a.country_code).localeCompare(countryName(b.country_code));
  const sorted = [...visited].sort(byName);
  const percent = Math.round((visited.length / WORLD_COUNTRY_COUNT) * 100);
  const continents = continentProgress(visited.map((c) => c.country_code));
  const continentsSeen = continents.filter((c) => c.visited > 0).length;
  const openOnMap = (code: string) => navigate(`/map?country=${code}`);

  async function share() {
    const text = `I’ve been to ${visited.length} of ${WORLD_COUNTRY_COUNT} countries (${percent}% of the world) 🌍 Tracked with Wanderly.`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setShared('Copied to your clipboard.');
      }
    } catch {
      // Sharing was cancelled.
    }
  }

  // Sections slide up one after another once the cover has started to open.
  let order = 0;
  const appear = (child: ReactNode) => (
    <div className="appear" style={{ animationDelay: `${CONTENT_DELAY + order++ * 90}ms` }}>{child}</div>
  );

  return (
    <div className="passport-page">
      <Screen eyebrow="Your travel story" title="Passport" action={<IconButton icon="share" label="Share your passport" onClick={() => void share()} />}>
        {shared ? <p className="small muted" role="status">{shared}</p> : null}
        <DataStatus loading={countries.loading && !countries.data} error={countries.error} onRetry={countries.reload} />

        {appear(
          <IdentityPage userId={user?.id ?? ''} email={user?.email ?? ''} name={profile?.full_name || profile?.username || null}
            countries={visited.length} cities={cities.cities.filter((c) => c.status === 'visited').length} continents={continentsSeen} avatar={<UserAvatar className="identity-avatar" />} />,
        )}

        {appear(
          <Card boxed style={{ padding: 0 }}>
            <WorldMap statuses={countries.statuses} interactive={false} height={240} />
          </Card>,
        )}

        {appear(
          <Card style={{ padding: 24, gap: 16 }}>
            <span className="small-bold primary-text">In total</span>
            <div className="passport-numbers">
              <div>
                <strong className="big-number visited">{visited.length}<span> / {WORLD_COUNTRY_COUNT}</span></strong>
                <span className="muted">countries</span>
              </div>
              <div>
                <strong className="big-number visited">{percent}<span>%</span></strong>
                <span className="muted">of the world</span>
              </div>
            </div>
            <div className="fill-in visited-bar"><ProgressBar value={visited.length / WORLD_COUNTRY_COUNT} label={`${percent} percent of the world`} /></div>
            <span className="small muted">Based on the {WORLD_COUNTRY_COUNT} UN member and observer states.</span>
          </Card>,
        )}

        {visited.length > 0 ? appear(
          <Card style={{ gap: 12 }}>
            <SectionHeader title="Stamps" detail={`${visited.length} countr${visited.length === 1 ? 'y' : 'ies'} stamped`} />
            <div className="stamps">
              {sorted.map((c, index) => (
                <CountryStamp key={c.country_code} code={c.country_code} visitedAt={c.visited_at}
                  delay={CONTENT_DELAY + 500 + Math.min(index, 12) * 120} onOpen={() => openOnMap(c.country_code)} />
              ))}
            </div>
          </Card>,
        ) : null}

        {appear(
          <Card style={{ gap: 8 }}>
            <SectionHeader title="My countries" detail={wishlist.length ? `${wishlist.length} more on your “Want to go” list` : undefined}
              action={<Link to="/map" className="btn small secondary">Add on the map</Link>} />
            {countries.data && visited.length === 0 ? (
              <EmptyState icon="public" title="Where have you been?" description="Open the map and click the countries you’ve visited. They will fill in here." />
            ) : null}
            {sorted.slice(0, PREVIEW_COUNT).map((c) => (
              <button key={c.id} type="button" className="list-row" onClick={() => openOnMap(c.country_code)}>
                <span className="flag big">{countryFlag(c.country_code)}</span>
                <span className="flex list-title">{countryName(c.country_code)}</span>
                <Icon name="chevron_right" className="muted" />
              </button>
            ))}
            {sorted.length > PREVIEW_COUNT ? (
              <details className="more-countries">
                <summary className="small primary-text">and {sorted.length - PREVIEW_COUNT} more</summary>
                {sorted.slice(PREVIEW_COUNT).map((c) => (
                  <button key={c.id} type="button" className="list-row" onClick={() => openOnMap(c.country_code)}>
                    <span className="flag big">{countryFlag(c.country_code)}</span>
                    <span className="flex list-title">{countryName(c.country_code)}</span>
                  </button>
                ))}
              </details>
            ) : null}
            {wishlist.length ? (
              <div className="tiles" style={{ marginTop: 8 }}>
                {[...wishlist].sort(byName).map((c) => (
                  <button key={c.id} type="button" className="tile row-sm wish-tile" onClick={() => openOnMap(c.country_code)}>
                    <span className="flag">{countryFlag(c.country_code)}</span>{countryName(c.country_code)}
                  </button>
                ))}
              </div>
            ) : null}
          </Card>,
        )}

        {appear(
          <Card style={{ gap: 14 }}>
            <SectionHeader title="My continents" />
            {continents.map((c) => (
              <div key={c.id} className="continent-row">
                <span className="continent-name">{c.name}</span>
                <div className="flex fill-in visited-bar"><ProgressBar value={c.visited / c.total} label={`${c.name}: ${c.visited} of ${c.total}`} /></div>
                <span className="small muted continent-count">{c.visited}/{c.total}</span>
                <span className="small-bold continent-percent">{Math.round((c.visited / c.total) * 100)}%</span>
              </div>
            ))}
          </Card>,
        )}
      </Screen>
      <PassportCover />
    </div>
  );
}
