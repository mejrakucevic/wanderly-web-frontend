import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../lib/api';
import { dateInTrip, todayISO } from '../lib/format';
import type { DiaryEntry, Place, Trip, Visibility } from '../lib/types';
import { PlaceField } from './place-field';
import { Alert, Button, ChipGroup, Select, Sheet, TextArea, TextField } from './ui';

export const VISIBILITY = [
  { value: 'private', label: 'Only me', icon: 'lock' },
  { value: 'trip', label: 'Trip members', icon: 'group' },
  { value: 'public', label: 'Public', icon: 'public' },
] as const;
const VISIBILITY_HINT: Record<Visibility, string> = {
  private: 'Only you can read this entry.',
  trip: 'Everyone in this trip can read it.',
  public: 'Trip members, and anyone with a share link that shows the diary.',
};

type Props = { trips: Trip[]; tripId?: string; entry?: DiaryEntry; onClose: () => void; onSaved: (entry: DiaryEntry) => void };

/** Write or edit a diary entry. Entries are personal: only the author can change them. */
export function EntryFormSheet({ trips, tripId, entry, onClose, onSaved }: Props) {
  const [trip, setTrip] = useState(entry?.trip_id ?? tripId ?? trips[0]?.id ?? '');
  const selected = trips.find((t) => t.id === trip);
  const [title, setTitle] = useState(entry?.title ?? '');
  const [date, setDate] = useState(entry?.entry_date ?? (selected ? dateInTrip(selected) : todayISO()));
  const [content, setContent] = useState(entry?.content ?? '');
  const [visibility, setVisibility] = useState<Visibility>(entry?.visibility ?? 'private');
  const [place, setPlace] = useState<Place | null>(entry?.place ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!trip) next.trip = 'Choose a trip.';
    if (!title.trim()) next.title = 'Give this memory a title.';
    if (!date) next.date = 'Choose a date.';
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = { title: title.trim(), entry_date: date, content, visibility, place };
    setBusy(true);
    setFailure(null);
    try {
      const saved = entry
        ? await api<DiaryEntry>(`/diary-entries/${entry.id}`, { method: 'PATCH', body })
        : await api<DiaryEntry>('/diary-entries', { method: 'POST', body: { ...body, trip_id: trip } });
      onSaved(saved);
      onClose();
    } catch (cause) {
      setFailure(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title={entry ? 'Edit entry' : 'New diary entry'} onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        {!entry && !tripId ? (
          <Select label="Trip" value={trip} onChange={(e) => setTrip(e.target.value)} error={errors.trip}>
            {trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </Select>
        ) : null}
        <TextField label="Title" placeholder="Sunset at Miradouro da Graça" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} maxLength={150} />
        <TextField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
        <PlaceField label="Where were you?" placeholder="Search a place" value={place} onChange={setPlace} />
        <TextArea label="Your story" placeholder="What happened? How did it feel?" value={content} onChange={(e) => setContent(e.target.value)} maxLength={50000} />
        <div className="stack-sm">
          <span className="small-bold">Who can read it</span>
          <ChipGroup label="Who can read it" options={VISIBILITY} value={visibility} onChange={setVisibility} wrap />
          <span className="small muted">{VISIBILITY_HINT[visibility]}</span>
        </div>
        <Alert error>{failure}</Alert>
        <Button type="submit" loading={busy}>{entry ? 'Save changes' : 'Save entry'}</Button>
      </form>
    </Sheet>
  );
}
