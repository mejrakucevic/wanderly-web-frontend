import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../lib/api';
import { dateInTrip } from '../lib/format';
import { planCategory, defaultPlanTitle } from '../lib/plan';
import type { Activity, ActivityCategory, Place, Trip } from '../lib/types';
import { PlaceField } from './place-field';
import { Alert, Button, ChipGroup, Sheet, TextArea, TextField } from './ui';

type Props = {
  trip: Trip; category: ActivityCategory; item?: Activity; readOnly: boolean; onClose: () => void; onChanged: () => void;
  /** Where the trip's other pins are, so place search ranks nearby results first. */
  near?: { lat: number; lng: number } | null;
};

/** Add or edit a plan item (stay, transport, activity, food, other). */
export function ActivityFormSheet({ trip, category: initialCategory, item, readOnly, onClose, onChanged, near }: Props) {
  const category = planCategory(item?.category ?? initialCategory);
  const [title, setTitle] = useState(item?.title ?? '');
  // Optional, like the app: click the chosen icon again to clear it.
  const [icon, setIcon] = useState<string | null>(item?.icon ?? null);
  const [date, setDate] = useState(item?.activity_date ?? dateInTrip(trip));
  const [endDate, setEndDate] = useState(item?.end_date ?? '');
  const [time, setTime] = useState(item?.start_time?.slice(0, 5) ?? '');
  const [cost, setCost] = useState(item?.cost != null ? String(item.cost) : '');
  const [notes, setNotes] = useState(item?.description ?? '');
  const [place, setPlace] = useState<Place | null>(item?.place ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const price = cost.trim() ? Number(cost.replace(',', '.')) : null;
    const next: Record<string, string> = {};
    if (!date) next.date = 'Choose a date.';
    if (endDate && endDate < date) next.endDate = `${category.endDateLabel ?? 'End'} can’t be before ${category.dateLabel.toLowerCase()}.`;
    if (price !== null && (!Number.isFinite(price) || price < 0)) next.cost = 'Enter a price, or leave it empty.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      title: (title.trim() || defaultPlanTitle(category.id, icon, place?.name)).slice(0, 150), icon, activity_date: date, end_date: category.endDateLabel && endDate ? endDate : null,
      start_time: time || null, cost: price, description: notes.trim() || null, place,
    };
    setBusy(true);
    setFailure(null);
    try {
      if (item) await api(`/activities/${item.id}`, { method: 'PATCH', body });
      else await api('/activities', { method: 'POST', body: { ...body, trip_id: trip.id, category: category.id } });
      onChanged();
      onClose();
    } catch (cause) {
      setFailure(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!item || !window.confirm(`Delete “${item.title}” from your plan?`)) return;
    setBusy(true);
    try {
      await api(`/activities/${item.id}`, { method: 'DELETE' });
      onChanged();
      onClose();
    } catch (cause) {
      setFailure(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <Sheet title={item ? (readOnly ? item.title : `Edit ${category.noun}`) : `Add ${category.noun}`} onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        <fieldset disabled={readOnly} className="stack" style={{ border: 0, padding: 0, margin: 0 }}>
          <ChipGroup label="Icon" wrap options={category.icons.map((choice) => ({ value: choice.id, label: choice.label, icon: choice.symbol }))} value={icon ?? ''} onChange={(next) => setIcon(next === icon ? null : next)} />
          <TextField label="Name" placeholder={category.titlePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} maxLength={150}
            hint={`Optional · leave empty to call it “${defaultPlanTitle(category.id, icon, place?.name)}”`} />
          <PlaceField value={place} disabled={readOnly} near={near}
            onChange={(next) => { setPlace(next); if (next && !title.trim()) setTitle(next.name.slice(0, 150)); }} />
          <div className="grid-2">
            <TextField label={category.dateLabel} type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
            {category.endDateLabel
              ? <TextField label={category.endDateLabel} type="date" min={date} value={endDate} onChange={(e) => setEndDate(e.target.value)} error={errors.endDate} />
              : <TextField label={category.timeLabel} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}
          </div>
          <div className="grid-2">
            {category.endDateLabel ? <TextField label={category.timeLabel} type="time" value={time} onChange={(e) => setTime(e.target.value)} /> : null}
            <TextField label={`Price (${trip.currency})`} inputMode="decimal" placeholder="Optional" value={cost} onChange={(e) => setCost(e.target.value)} error={errors.cost}
              hint="Counts as planned in your budget." />
          </div>
          <TextArea label="Notes" placeholder="Booking number, address, what to bring…" value={notes} onChange={(e) => setNotes(e.target.value)} style={{ minHeight: 100 }} />
        </fieldset>
        <Alert error>{failure}</Alert>
        {readOnly ? <p className="small muted">You can view this trip but not change it.</p> : (
          <>
            <Button type="submit" loading={busy}>{item ? 'Save changes' : `Add ${category.noun}`}</Button>
            {item ? <Button variant="danger" icon="delete" disabled={busy} onClick={remove}>Delete</Button> : null}
          </>
        )}
      </form>
    </Sheet>
  );
}
