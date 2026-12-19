import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TripCard } from '../components/cards';
import { TripFormSheet } from '../components/trip-form';
import { TripsSwitch } from '../components/trips-switch';
import { Button, ChipGroup, DataStatus, EmptyState, Icon, IconButton, Screen, SectionHeader } from '../components/ui';
import { tripPhase } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { Trip } from '../lib/types';

type Filter = 'upcoming' | 'past' | 'all';
const FILTERS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All trips' },
] as const;

export function TripsPage() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi<Trip[]>('/trips?limit=100');
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [query, setQuery] = useState('');
  // ?new=1 opens the new-trip form (e.g. from Friends → Feed, "Plan a trip to start posting").
  const [params] = useSearchParams();
  const [creating, setCreating] = useState(params.get('new') === '1');
  const trips = data ?? [];

  const search = query.trim().toLowerCase();
  const matching = trips.filter((trip) => !search || `${trip.title} ${trip.destination}`.toLowerCase().includes(search));
  const byStart = (a: Trip, b: Trip) => a.start_date.localeCompare(b.start_date);
  const sections = [
    { key: 'ongoing', title: 'Happening now', trips: matching.filter((t) => tripPhase(t) === 'ongoing'), show: filter !== 'past' },
    { key: 'upcoming', title: 'Coming up', trips: matching.filter((t) => tripPhase(t) === 'upcoming').sort(byStart), show: filter !== 'past' },
    { key: 'past', title: 'Past adventures', trips: matching.filter((t) => tripPhase(t) === 'past').sort((a, b) => byStart(b, a)), show: filter !== 'upcoming' },
  ].filter((section) => section.show && section.trips.length > 0);

  return (
    <Screen eyebrow="Your next chapter" title="My Trips" action={<IconButton icon="add" label="Plan a new trip" variant="primary" onClick={() => setCreating(true)} />}>
      <TripsSwitch value="trips" />
      <DataStatus loading={loading && !data} error={error} onRetry={reload} />
      <label className="search">
        <Icon name="search" size={18} className="muted" />
        <input type="search" aria-label="Search trips" placeholder="Search trips or destinations" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <ChipGroup label="Filter trips" options={FILTERS} value={filter} onChange={setFilter} />

      {sections.map((section) => (
        <section key={section.key} className="stack">
          <SectionHeader title={section.title} detail={`${section.trips.length} trip${section.trips.length === 1 ? '' : 's'}`} />
          {section.trips.map((trip, index) => <div key={trip.id} className="stagger" style={{ '--i': index } as React.CSSProperties}><TripCard trip={trip} compact={section.key === 'past'} /></div>)}
        </section>
      ))}

      {data && sections.length === 0 ? (
        search ? (
          <EmptyState icon="search" title="No trips found" description={`Nothing matches “${query.trim()}”. Try another name or destination.`} />
        ) : (
          <EmptyState icon="luggage" title={filter === 'past' ? 'No past trips yet' : 'A new adventure starts here'}
            description="Keep your destinations, dates, budget and plans together, from the first idea to the journey home.">
            <Button onClick={() => setCreating(true)}>Plan a trip</Button>
          </EmptyState>
        )
      ) : null}

      {creating ? <TripFormSheet onClose={() => setCreating(false)} onSaved={(trip) => navigate(`/trips/${trip.id}`)} /> : null}
    </Screen>
  );
}
