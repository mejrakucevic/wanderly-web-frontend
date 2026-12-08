import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EntryCard } from '../components/cards';
import { EntryFormSheet } from '../components/entry-form';
import { TripsSwitch } from '../components/trips-switch';
import { Button, ChipGroup, DataStatus, EmptyState, IconButton, Screen, SectionHeader } from '../components/ui';
import { formatDate } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { DiaryEntry, Trip } from '../lib/types';

export function DiaryPage() {
  const navigate = useNavigate();
  const entries = useApi<DiaryEntry[]>('/diary-entries?limit=100');
  const trips = useApi<Trip[]>('/trips?limit=100');
  const [tripFilter, setTripFilter] = useState('all');
  const [writing, setWriting] = useState(false);
  const all = entries.data ?? [];
  const tripList = trips.data ?? [];

  const titles = new Map(tripList.map((t) => [t.id, t.title]));
  const options = [{ value: 'all', label: 'All entries' }, ...tripList.filter((t) => all.some((e) => e.trip_id === t.id)).map((t) => ({ value: t.id, label: t.title }))];
  const visible = all.filter((e) => tripFilter === 'all' || e.trip_id === tripFilter).sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  // Grouped by month, newest first: "November 2026" → entries
  const months = new Map<string, DiaryEntry[]>();
  visible.forEach((e) => {
    const key = formatDate(e.entry_date, { month: 'long', year: 'numeric' });
    months.set(key, [...(months.get(key) ?? []), e]);
  });
  const write = () => setWriting(true);

  return (
    <Screen eyebrow="Travel diary" title="Memories" action={tripList.length ? <IconButton icon="add" label="Write a new entry" variant="primary" onClick={write} /> : undefined}>
      <TripsSwitch value="diary" />
      <DataStatus loading={entries.loading && !entries.data} error={entries.error ?? trips.error} onRetry={() => { entries.reload(); trips.reload(); }} />
      {all.length > 0 ? <ChipGroup label="Filter by trip" options={options} value={tripFilter} onChange={setTripFilter} /> : null}
      {[...months].map(([month, items]) => (
        <section key={month} className="stack">
          <SectionHeader title={month} />
          {items.map((entry, index) => <div key={entry.id} className="stagger" style={{ '--i': index } as React.CSSProperties}><EntryCard entry={entry} tripTitle={tripFilter === 'all' ? titles.get(entry.trip_id) : undefined} /></div>)}
        </section>
      ))}
      {entries.data && trips.data && visible.length === 0 ? (
        <EmptyState icon="menu_book" title="Your story starts here" description="Capture the moments, feelings and little details you never want to forget.">
          {tripList.length ? <Button onClick={write}>Write your first entry</Button> : <Button onClick={() => navigate('/trips')}>Plan a trip first</Button>}
        </EmptyState>
      ) : null}
      {writing ? <EntryFormSheet trips={tripList} tripId={tripFilter === 'all' ? undefined : tripFilter} onClose={() => setWriting(false)} onSaved={entries.reload} /> : null}
    </Screen>
  );
}
