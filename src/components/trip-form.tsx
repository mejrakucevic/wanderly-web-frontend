import { useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import { addDaysISO } from '../lib/dates';
import { todayISO } from '../lib/format';
import type { Trip } from '../lib/types';
import { DestinationField } from './destination-field';
import { Alert, Button, Sheet, TextArea, TextField } from './ui';

type Props = {
  trip?: Trip; onClose: () => void; onSaved: (trip: Trip) => void; onDeleted?: () => void;
  /** Pre-fills a new trip's destination, e.g. "Plan a trip to Portugal" from the map. */
  destination?: string;
};

/** Create or edit a trip. Only the owner edits; the currency change re-prices every expense on the server. */
export function TripFormSheet({ trip, onClose, onSaved, onDeleted, destination: suggested }: Props) {
  const [title, setTitle] = useState(trip?.title ?? '');
  const [destination, setDestination] = useState(trip?.destination ?? suggested ?? '');
  // Picked from the list (an existing trip's or a suggested destination counts as picked).
  const [picked, setPicked] = useState(Boolean(trip?.destination ?? suggested));
  const [start, setStart] = useState(trip?.start_date ?? addDaysISO(todayISO(), 30));
  const [end, setEnd] = useState(trip?.end_date ?? addDaysISO(todayISO(), 36));
  const [budget, setBudget] = useState(trip ? String(trip.budget) : '');
  const [currency, setCurrency] = useState(trip?.currency ?? 'EUR');
  const [description, setDescription] = useState(trip?.description ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const amount = budget.trim() ? Number(budget.replace(',', '.')) : 0;
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Give your trip a name.';
    if (!destination.trim()) next.destination = 'Where are you going?';
    else if (!picked) next.destination = 'Choose a city or country from the list.';
    if (!start) next.start_date = 'Choose a start date.';
    if (!end) next.end_date = 'Choose an end date.';
    else if (start && end < start) next.end_date = 'The trip can’t end before it starts.';
    if (!Number.isFinite(amount) || amount < 0) next.budget = 'Enter a number, or leave it empty.';
    if (!/^[A-Z]{3}$/.test(currency)) next.currency = 'Use a 3-letter code, e.g. EUR or BAM.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = { title: title.trim(), destination: destination.trim(), start_date: start, end_date: end, budget: amount, currency, description: description.trim() || null };
    setBusy('save');
    setFailure(null);
    try {
      const saved = trip
        ? await api<Trip>(`/trips/${trip.id}`, { method: 'PATCH', body })
        : await api<Trip>('/trips', { method: 'POST', body });
      onSaved(saved);
      onClose();
    } catch (cause) {
      setFailure(errorMessage(cause));
      if (cause instanceof ApiError) setErrors(Object.fromEntries(cause.details.map((d) => [d.field, d.message])));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!trip || !window.confirm(`Delete “${trip.title}”? Its plan, spending, diary entries and share links are deleted too. This can’t be undone.`)) return;
    setBusy('delete');
    try {
      await api(`/trips/${trip.id}`, { method: 'DELETE' });
      onDeleted?.();
    } catch (cause) {
      setFailure(errorMessage(cause));
      setBusy(null);
    }
  }

  return (
    <Sheet title={trip ? 'Edit trip' : 'Plan a new trip'} onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        <TextField label="Trip name" placeholder="Summer in Portugal" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} maxLength={150} />
        <DestinationField value={destination} picked={picked} error={errors.destination} onChange={(next, chosen) => { setDestination(next); setPicked(chosen); }} />
        <div className="grid-2">
          <TextField label="Start date" type="date" value={start} onChange={(e) => setStart(e.target.value)} error={errors.start_date} />
          <TextField label="End date" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} error={errors.end_date} />
        </div>
        <div className="grid-2">
          <TextField label="Budget" inputMode="decimal" placeholder="1500" value={budget} onChange={(e) => setBudget(e.target.value)} error={errors.budget} />
          <TextField label="Currency" value={currency} maxLength={3} onChange={(e) => setCurrency(e.target.value.toUpperCase())} error={errors.currency}
            hint={trip && currency !== trip.currency ? 'All spending will be converted into the new currency.' : 'e.g. EUR, BAM, RSD, USD'} />
        </div>
        <TextArea label="Notes" placeholder="What is this trip about?" value={description} onChange={(e) => setDescription(e.target.value)} style={{ minHeight: 100 }} />
        <Alert error>{failure}</Alert>
        <Button type="submit" loading={busy === 'save'} disabled={busy !== null}>{trip ? 'Save changes' : 'Create trip'}</Button>
        {trip && onDeleted ? <Button variant="danger" icon="delete" loading={busy === 'delete'} disabled={busy !== null} onClick={remove}>Delete trip</Button> : null}
      </form>
    </Sheet>
  );
}
