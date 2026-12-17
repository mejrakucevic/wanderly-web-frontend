import { useState } from 'react';
import { CapsuleCard } from '../../components/capsule-card';
import { EntryCard } from '../../components/cards';
import { EntryFormSheet } from '../../components/entry-form';
import { Button, DataStatus, EmptyState } from '../../components/ui';
import { personName } from '../../lib/format';
import type { ApiState } from '../../lib/hooks';
import type { DiaryEntry, Member, Trip } from '../../lib/types';

/** Your entries for this trip, plus entries other members shared with the trip. */
export function DiaryTab({ trip, me, state, members }: { trip: Trip; me: string; state: ApiState<DiaryEntry[]>; members: Member[] }) {
  const [writing, setWriting] = useState(false);
  const entries = [...(state.data ?? [])].sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  const author = (id: string) => (id === me ? undefined : `by ${personName(members.find((m) => m.user_id === id)?.email)}`);
  return (
    <div className="stack">
      <Button icon="edit" onClick={() => setWriting(true)}>Write a diary entry</Button>
      <CapsuleCard tripId={trip.id} />
      <DataStatus loading={state.loading && !state.data} error={state.error} onRetry={state.reload} />
      {entries.map((entry) => <EntryCard key={entry.id} entry={entry} tripTitle={author(entry.user_id)} />)}
      {state.data && entries.length === 0 ? (
        <EmptyState icon="menu_book" title="No memories yet" description="Capture the moments, feelings and little details you never want to forget." />
      ) : null}
      {writing ? <EntryFormSheet trips={[trip]} tripId={trip.id} onClose={() => setWriting(false)} onSaved={state.reload} /> : null}
    </div>
  );
}
