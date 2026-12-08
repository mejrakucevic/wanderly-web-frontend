import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CONTINENTS, continentOf, countryFlag, countryName } from '../lib/countries';
import { errorMessage } from '../lib/api';
import { formatDateRange } from '../lib/format';
import type { Country, Trip } from '../lib/types';
import type { CountryStatus } from './world-map';
import { Alert, Icon, IconButton, Spinner } from './ui';

type Props = {
  code: string;
  saved: Country | undefined;
  trips: Trip[];
  busy: boolean;
  onToggle: (status: CountryStatus) => Promise<void>;
  onRemove: () => Promise<void>;
  onPlanTrip: (destination: string) => void;
  onClose: () => void;
  /** Extra sections between Explore and the trips (the cities, once they exist). */
  children?: React.ReactNode;
};

/**
 * The panel for the selected country, like the app's: a big orange "Visited" button (with ⋯ for
 * "Move to Want to go" and "Remove"), "Want to go", Explore, cities, and your trips there.
 */
export function CountryPanel({ code, saved, trips, busy, onToggle, onRemove, onPlanTrip, onClose, children }: Props) {
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const name = countryName(code);
  const continent = continentOf(code);
  const isVisited = saved?.status === 'visited';
  const isWishlist = saved?.status === 'wishlist';
  const lower = name.toLowerCase();
  const tripsHere = trips.filter((t) => t.destination.toLowerCase().includes(lower)).sort((a, b) => b.start_date.localeCompare(a.start_date));

  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenu(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape); };
  }, [menu]);

  async function run(action: () => Promise<void>) {
    setMenu(false);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <section className="map-bottom country-panel" aria-label={name}>
      <div className="row">
        <span className="flag big">{countryFlag(code)}</span>
        <div className="flex">
          <h2>{name}</h2>
          <span className="small muted">{continent ? CONTINENTS[continent].name : 'Territory · not counted in the 195'}</span>
        </div>
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>

      <div className="visited-row" ref={menuRef}>
        <button type="button" className={`visited-button ${isVisited ? 'on' : ''}`} aria-pressed={isVisited} disabled={busy}
          aria-label={isVisited ? `${name}, visited. More options` : `Mark ${name} as visited`}
          onClick={() => (isVisited ? setMenu((open) => !open) : void run(() => onToggle('visited')))}>
          {busy ? <Spinner /> : <Icon name={isVisited ? 'check' : 'flag'} size={22} />}
          <span>{isVisited ? 'Visited' : 'I’ve been here'}</span>
          {isVisited ? <Icon name="more_horiz" size={22} className="visited-more" /> : null}
        </button>
        {menu ? (
          <div className="menu" role="menu">
            <button type="button" role="menuitem" onClick={() => void run(() => onToggle('wishlist'))}><Icon name="favorite" size={18} /> Move to “Want to go”</button>
            <button type="button" role="menuitem" className="danger-text" onClick={() => void run(onRemove)}><Icon name="delete" size={18} /> Remove from my countries</button>
          </div>
        ) : null}
      </div>

      {!isVisited ? (
        <button type="button" className={`wish-button ${isWishlist ? 'on' : ''}`} aria-pressed={isWishlist} disabled={busy}
          onClick={() => void run(() => onToggle('wishlist'))}>
          <Icon name="favorite" size={20} />
          {isWishlist ? 'On your “Want to go” list · tap to remove' : 'Want to go'}
        </button>
      ) : null}

      <Link to={`/explore/countries/${code}`} className="wish-button explore-link">
        <Icon name="explore" size={20} /> Explore {name}: facts, weather, holidays
      </Link>

      {children}

      <div className="stack-sm">
        <span className="small-bold muted caps">Your trips here</span>
        {tripsHere.map((trip) => (
          <Link key={trip.id} to={`/trips/${trip.id}`} className="trip-link">
            <Icon name="luggage" size={18} /> <span className="flex">{trip.title}</span>
            <span className="small muted">{formatDateRange(trip.start_date, trip.end_date)}</span>
          </Link>
        ))}
        <button type="button" className="dashed-button" onClick={() => onPlanTrip(name)}>
          <Icon name="add" size={20} /> Plan a trip to {name}
        </button>
      </div>
      <Alert error>{error}</Alert>
    </section>
  );
}
