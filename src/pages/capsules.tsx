import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Menu } from '../components/menu';
import { Alert, Button, ChipGroup, DataStatus, EmptyState, Icon, Screen, Sheet, TextArea, TextField } from '../components/ui';
import { api, errorMessage, fileUrl } from '../lib/api';
import { useAuth } from '../lib/auth';
import { capsuleCountdown, DEFAULT_CAPSULE_TITLE, openingChoices, type Capsule, type CapsuleAuthor } from '../lib/capsules';
import { addDaysISO } from '../lib/dates';
import { formatDate, personName, todayISO } from '../lib/format';
import { useApi } from '../lib/hooks';
import { IMAGE_TYPES, photoProblem } from '../lib/image';
import { removeTripPhoto, uploadTripPhoto } from '../lib/trip-photos';
import type { Member, Trip } from '../lib/types';

/** A trip's time capsules: sealed ones count down, opened ones can be unsealed and read. */
export function CapsulesPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const trip = useApi<Trip>(`/trips/${id}`);
  const members = useApi<Member[]>(`/trips/${id}/members`);
  const capsules = useApi<Capsule[]>(`/trips/${id}/capsules`);
  const [form, setForm] = useState<{ capsuleId?: string } | null>(null);
  const nameOf = (author: CapsuleAuthor) => (author.user_id === user?.id
    ? 'You' : author.name ?? personName(members.data?.find((m) => m.user_id === author.user_id)?.email));

  return (
    <Screen back={`/trips/${id}?tab=diary`} eyebrow={trip.data?.title} title="Time capsules"
      description="Write something now, read it together later. Nobody can peek before the day, not even you.">
      <DataStatus loading={capsules.loading && !capsules.data} error={capsules.error} onRetry={capsules.reload} />
      {capsules.data?.length === 0 ? (
        <EmptyState icon="lock" title="Nothing sealed yet" description="What do you want to remember about this trip in a year? Everyone in the trip can add a message." />
      ) : null}
      {capsules.data ? <Button icon="lock" onClick={() => setForm({})}>Seal a new capsule</Button> : null}
      <div className="stack">
        {(capsules.data ?? []).map((capsule, index) => (
          <div key={capsule.id} className="fade-in-up" style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}>
            <CapsuleItem tripId={id} capsule={capsule} nameOf={nameOf} onChange={capsules.reload} onAdd={() => setForm({ capsuleId: capsule.id })} />
          </div>
        ))}
      </div>
      {form && trip.data ? <CapsuleFormSheet trip={trip.data} capsuleId={form.capsuleId} onClose={() => setForm(null)} onSaved={capsules.reload} /> : null}
    </Screen>
  );
}

function CapsuleItem({ tripId, capsule, nameOf, onChange, onAdd }: {
  tripId: string; capsule: Capsule; nameOf: (author: CapsuleAuthor) => string; onChange: () => void; onAdd: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      onChange();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  const others = capsule.authors.length - (capsule.i_added ? 1 : 0);
  const names = capsule.authors.map(nameOf);
  const menu = [
    ...(capsule.i_added && !capsule.is_open ? [{ label: 'Take my message out', icon: 'undo', onSelect: () => void run(() => api(`/trips/${tripId}/capsules/${capsule.id}/notes`, { method: 'DELETE' })) }] : []),
    ...(capsule.can_delete ? [{
      label: 'Delete capsule', icon: 'delete', danger: true,
      onSelect: () => {
        const warning = others > 0 ? `${others} other message${others === 1 ? '' : 's'} will be lost too. This can’t be undone.` : 'This can’t be undone.';
        if (window.confirm(`Delete “${capsule.title}”? ${warning}`)) void run(() => api(`/trips/${tripId}/capsules/${capsule.id}`, { method: 'DELETE' }));
      },
    }] : []),
  ];
  return (
    <article className="card capsule">
      <div className="row">
        <div className={`seal${capsule.is_open ? ' open' : ''}${capsule.is_open && !revealed ? ' waiting' : ''}`} aria-hidden="true">
          <Icon key={String(capsule.is_open)} name={capsule.is_open ? 'auto_awesome' : 'lock'} size={24} />
        </div>
        <div className="flex stack-xs">
          <h2 className="capsule-title">{capsule.title}</h2>
          <span className={`small ${capsule.is_open ? 'gold-text' : 'primary-text'}`}>
            {capsule.is_open ? `Opened ${formatDate(capsule.opens_on)}` : `${capsuleCountdown(capsule.opens_on, todayISO())} · ${formatDate(capsule.opens_on)}`}
          </span>
          <span className="small muted">{names.length ? `From ${names.join(', ')}` : 'Empty'}</span>
        </div>
        <Menu label={`Options for ${capsule.title}`} items={menu} />
      </div>
      <Alert error>{error}</Alert>
      {!capsule.is_open && !capsule.i_added ? <Button variant="secondary" icon="edit" onClick={onAdd}>Add my message</Button> : null}
      {capsule.is_open && !revealed && capsule.notes?.length ? <Button icon="auto_awesome" onClick={() => setRevealed(true)}>Break the seal</Button> : null}
      {revealed ? (capsule.notes ?? []).map((note, index) => {
        const photo = fileUrl(note.photo_url);
        return (
          <div key={note.id} className="capsule-note fade-in-up" style={{ animationDelay: `${250 + index * 350}ms` }}>
            <span className="small-bold gold-text">{nameOf(note)}</span>
            {photo ? <img src={photo} alt={`Photo from ${nameOf(note)}`} className="capsule-photo" />
              : note.has_photo ? <span className="small muted">The photo can’t be shown right now.</span> : null}
            {note.message ? <p className="pre-wrap">{note.message}</p> : null}
            <span className="small muted">Written {formatDate(note.created_at.slice(0, 10))}</span>
          </div>
        );
      }) : null}
    </article>
  );
}

/** Starts a capsule, or (with capsuleId) adds my message to one. */
function CapsuleFormSheet({ trip, capsuleId, onClose, onSaved }: { trip: Trip; capsuleId?: string; onClose: () => void; onSaved: () => void }) {
  const today = todayISO();
  const choices = openingChoices(today, trip.end_date);
  const [title, setTitle] = useState('');
  const [opensOn, setOpensOn] = useState(choices[1].value);
  const [message, setMessage] = useState('');
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function choosePhoto(file: File | undefined) {
    if (!file) return;
    const problem = photoProblem(file);
    if (problem) return setError(problem);
    setError(null);
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto({ file, preview: URL.createObjectURL(file) });
  }

  async function seal(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!message.trim() && !photo) return setError('Write a message or add a photo.');
    setSaving(true);
    setError(null);
    let path: string | null = null;
    try {
      path = photo ? await uploadTripPhoto(trip.id, photo.file) : null;
      const note = { message: message.trim(), photo_path: path };
      if (capsuleId) await api(`/trips/${trip.id}/capsules/${capsuleId}/notes`, { method: 'POST', body: note });
      else await api(`/trips/${trip.id}/capsules`, { method: 'POST', body: { title: title.trim() || DEFAULT_CAPSULE_TITLE, opens_on: opensOn, ...note } });
      if (photo) URL.revokeObjectURL(photo.preview);
      onSaved();
      onClose();
    } catch (cause) {
      if (path) void removeTripPhoto(path); // don't leave an unused file behind
      setError(errorMessage(cause));
      setSaving(false);
    }
  }

  return (
    <Sheet title={capsuleId ? 'Add my message' : 'New time capsule'} onClose={onClose}>
      <form className="stack" onSubmit={seal} noValidate>
        <TextArea label="Your message" placeholder="What made you laugh today? What do you hope is different by then?" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={5} />
        {photo ? (
          <div className="capsule-photo-pick">
            <img src={photo.preview} alt="Chosen photo" className="capsule-photo" />
            <button type="button" className="photo-remove" aria-label="Remove photo" onClick={() => { URL.revokeObjectURL(photo.preview); setPhoto(null); }}><Icon name="close" size={16} /></button>
          </div>
        ) : (
          <label className="add-photos">
            <Icon name="add_a_photo" size={24} />
            <span className="small-bold">Add a photo</span>
            <input type="file" accept={IMAGE_TYPES.join(',')} hidden onChange={(e) => choosePhoto(e.target.files?.[0])} />
          </label>
        )}
        {capsuleId ? null : (
          <>
            <TextField label="Name" hint="Optional. Everyone in the trip sees the name." placeholder={DEFAULT_CAPSULE_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
            <div className="stack-sm">
              <span className="small-bold">When can it be opened?</span>
              <ChipGroup label="When can it be opened?" options={choices} value={opensOn} onChange={setOpensOn} wrap />
              <TextField label="Or pick a day" type="date" value={opensOn} min={addDaysISO(today, 1)} max={addDaysISO(today, 3650)} onChange={(e) => e.target.value && setOpensOn(e.target.value)} />
            </div>
          </>
        )}
        <p className="small muted">
          {capsuleId
            ? 'Once sealed, you can’t read or change your message until the capsule opens. You can take it out again.'
            : `Once sealed, nobody can read it until ${formatDate(opensOn)}, not even you. Others in the trip can add their own messages.`}
        </p>
        <Alert error>{error}</Alert>
        <Button type="submit" icon="lock" loading={saving}>Seal</Button>
      </form>
    </Sheet>
  );
}
