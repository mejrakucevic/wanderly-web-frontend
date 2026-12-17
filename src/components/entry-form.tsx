import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage, fileUrl } from '../lib/api';
import { dateInTrip, todayISO } from '../lib/format';
import { useApi } from '../lib/hooks';
import { IMAGE_TYPES, MAX_ENTRY_PHOTOS, photoProblem } from '../lib/image';
import { useProfile } from '../lib/profile-store';
import { showToast } from '../lib/toast';
import { removeTripPhoto, uploadTripPhoto } from '../lib/trip-photos';
import type { DiaryEntry, DiaryPhoto, Place, Trip, Visibility } from '../lib/types';
import { PlaceField } from './place-field';
import { Alert, Button, Icon, Select, Sheet, TextArea, TextField } from './ui';

export const VISIBILITY = [
  { value: 'private', label: 'Only me', icon: 'lock' },
  { value: 'trip', label: 'My trip', icon: 'group' },
  { value: 'public', label: 'Share links', icon: 'link' },
] as const;

/** Who can read an entry (like the app). "feed" is a public entry that is also posted to the Wanderly feed. */
type Audience = Visibility | 'feed';
const AUDIENCES: { value: Audience; label: string; icon: string; detail: string }[] = [
  { value: 'feed', label: 'Wanderly feed', icon: 'public', detail: 'Every Wanderly traveler sees it in Friends → Feed, with your name and profile photo. Your trip and email stay hidden.' },
  { value: 'trip', label: 'My trip', icon: 'group', detail: 'Everyone in this trip can read it.' },
  { value: 'public', label: 'Share links', icon: 'link', detail: 'Everyone in this trip, and people you send a share link that shows the diary.' },
  { value: 'private', label: 'Only me', icon: 'lock', detail: 'Only you can read this entry.' },
];

/** A photo picked here, shown from memory until it is uploaded on save. */
type NewPhoto = { file: File; preview: string };

type Props = {
  trips: Trip[]; tripId?: string; entry?: DiaryEntry; onClose: () => void; onSaved: (entry: DiaryEntry) => void;
  /** Opened from Friends → Feed: a new post for the Wanderly feed. */
  post?: boolean;
};

/**
 * Write or edit a diary entry. Entries are personal: only the author can change them. Up to 10
 * photos: new ones are uploaded on save, photos taken out are removed (with their files).
 */
export function EntryFormSheet({ trips, tripId, entry, onClose, onSaved, post = false }: Props) {
  const [trip, setTrip] = useState(entry?.trip_id ?? tripId ?? trips[0]?.id ?? '');
  const selected = trips.find((t) => t.id === trip);
  const [title, setTitle] = useState(entry?.title ?? '');
  const [date, setDate] = useState(entry?.entry_date ?? (selected ? dateInTrip(selected) : todayISO()));
  const [content, setContent] = useState(entry?.content ?? '');
  const [audience, setAudience] = useState<Audience>(post || entry?.posted_at ? 'feed' : entry?.visibility ?? 'private');
  const visibility: Visibility = audience === 'feed' ? 'public' : audience;
  const isPost = audience === 'feed';
  const [place, setPlace] = useState<Place | null>(entry?.place ?? null);
  const { profile } = useProfile();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // Once saved, a retry (e.g. after a photo failed) changes this entry instead of adding another.
  const [current, setCurrent] = useState(entry);

  // Photos: the saved ones (minus those taken out here) and new ones, uploaded on save.
  const saved = useApi<DiaryPhoto[]>(current ? `/diary-entries/${current.id}/photos` : null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [added, setAdded] = useState<NewPhoto[]>([]);
  const kept = (saved.data ?? []).filter((photo) => !removed.includes(photo.id));
  const photoCount = kept.length + added.length;
  const picker = useRef<HTMLInputElement>(null);
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function choosePhotos(files: FileList | null) {
    const picked = Array.from(files ?? []);
    if (picker.current) picker.current.value = '';
    const problem = picked.map(photoProblem).find(Boolean);
    setErrors((now) => ({ ...now, photos: problem ?? '' }));
    const fresh = picked.filter((file) => !photoProblem(file)).slice(0, Math.max(0, MAX_ENTRY_PHOTOS - photoCount));
    if (fresh.length < picked.length && !problem) setErrors((now) => ({ ...now, photos: `An entry can have up to ${MAX_ENTRY_PHOTOS} photos.` }));
    setAdded((list) => [...list, ...fresh.map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { file, preview };
    })]);
  }

  function dropNew(photo: NewPhoto) {
    URL.revokeObjectURL(photo.preview);
    previews.current.delete(photo.preview);
    setAdded((list) => list.filter((p) => p !== photo));
  }

  /** Removes photos taken out here, then uploads and adds the new ones (each step is kept on failure). */
  async function savePhotos(stored: DiaryEntry) {
    for (const id of removed) {
      await api(`/diary-entries/${stored.id}/photos/${id}`, { method: 'DELETE' }).catch((cause) => {
        if (!(cause instanceof ApiError && cause.status === 404)) throw cause; // already gone
      });
    }
    for (const photo of added) {
      const path = await uploadTripPhoto(stored.trip_id, photo.file);
      try {
        await api(`/diary-entries/${stored.id}/photos`, { method: 'POST', body: { storage_path: path } });
      } catch (cause) {
        void removeTripPhoto(path);
        throw cause;
      }
      dropNew(photo);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!trip) next.trip = 'Choose a trip.';
    if (!title.trim()) next.title = 'Give this memory a title.';
    if (!date) next.date = 'Choose a date.';
    setErrors(next);
    if (Object.keys(next).length) return;
    let stored: DiaryEntry | undefined;
    const body = { title: title.trim(), entry_date: date, content, visibility, place, in_feed: isPost };
    setBusy(true);
    setFailure(null);
    try {
      stored = current
        ? await api<DiaryEntry>(`/diary-entries/${current.id}`, { method: 'PATCH', body })
        : await api<DiaryEntry>('/diary-entries', { method: 'POST', body: { ...body, trip_id: trip } });
      setCurrent(stored);
      await savePhotos(stored);
      onSaved(stored);
      onClose();
    } catch (cause) {
      if (stored) {
        // The entry is saved: a photo problem must not leave the form open (saving again could
        // make a second entry), so it is reported and the photos can be added from the entry.
        onSaved(stored);
        onClose();
        showToast(`Entry saved, photos not added. ${errorMessage(cause)} Open the entry and click edit to try the photos again.`, { error: true });
      } else {
        setFailure(errorMessage(cause));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title={current ? 'Edit entry' : post ? 'New post' : 'New diary entry'} onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        {!current && !tripId ? (
          <Select label="Trip" value={trip} onChange={(e) => setTrip(e.target.value)} error={errors.trip}>
            {trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </Select>
        ) : null}
        <TextField label="Title" placeholder="Sunset at Miradouro da Graça" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} maxLength={150} />
        <TextField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
        <PlaceField label="Where were you?" placeholder="Search a place" value={place} onChange={setPlace} />
        <TextArea label="Your story" placeholder="What happened? How did it feel?" value={content} onChange={(e) => setContent(e.target.value)} maxLength={50000} />
        <div className="stack-sm">
          <span className="small-bold">Photos{photoCount ? ` · ${photoCount} of ${MAX_ENTRY_PHOTOS}` : ''}</span>
          {photoCount ? (
            <ul className="photo-strip" aria-label="Photos in this entry">
              {kept.map((photo) => (
                <PhotoThumb key={photo.id} src={fileUrl(photo.url)} onRemove={() => setRemoved((ids) => [...ids, photo.id])} />
              ))}
              {added.map((photo) => <PhotoThumb key={photo.preview} src={photo.preview} onRemove={() => dropNew(photo)} />)}
            </ul>
          ) : null}
          {photoCount < MAX_ENTRY_PHOTOS ? (
            <button type="button" className="add-photos" onClick={() => picker.current?.click()}>
              <Icon name="add_a_photo" size={24} />
              <span className="small-bold">{photoCount ? 'Add more photos' : 'Add photos'}</span>
            </button>
          ) : null}
          <input ref={picker} type="file" accept={IMAGE_TYPES.join(',')} multiple hidden onChange={(e) => choosePhotos(e.target.files)} />
          {errors.photos ? <span className="small error-text" role="alert">{errors.photos}</span> : <span className="small muted">JPEG, PNG or WebP, at most 10 MB each. They are uploaded when you save.</span>}
          {saved.error ? <span className="small error-text">Saved photos could not be loaded.</span> : null}
        </div>
        <div className="stack-sm">
          <span className="small-bold" id="audience-label">Who can see it</span>
          <div role="radiogroup" aria-labelledby="audience-label" className="audiences">
            {AUDIENCES.map((option) => {
              const chosen = option.value === audience;
              return (
                <button key={option.value} type="button" role="radio" aria-checked={chosen} className={`audience${chosen ? ' chosen' : ''}`} onClick={() => setAudience(option.value)}>
                  <Icon name={option.icon} size={20} />
                  <span className="flex stack-xs">
                    <span className="small-bold">{option.label}</span>
                    {chosen ? <span className="small muted">{option.detail}</span> : null}
                  </span>
                  {chosen ? <Icon name="check" size={18} /> : null}
                </button>
              );
            })}
          </div>
          {isPost && !profile?.full_name && !profile?.username ? <span className="small primary-text">Add a name on your Profile, or it shows as “Wanderly traveler”.</span> : null}
        </div>
        <Alert error>{failure}</Alert>
        <Button type="submit" loading={busy}>{isPost && !current?.posted_at ? 'Post' : current ? 'Save changes' : 'Save entry'}</Button>
      </form>
    </Sheet>
  );
}

/** A photo in the form with a button to take it out. */
function PhotoThumb({ src, onRemove }: { src: string | null; onRemove: () => void }) {
  return (
    <li className="photo-thumb">
      {src ? <img src={src} alt="" /> : null}
      <button type="button" className="photo-remove" aria-label="Remove photo" title="Remove photo" onClick={onRemove}>
        <Icon name="close" size={16} />
      </button>
    </li>
  );
}
