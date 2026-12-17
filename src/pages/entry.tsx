import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EntryFormSheet, VISIBILITY } from '../components/entry-form';
import { PlacesMap } from '../components/map';
import { PhotoGallery } from '../components/photo-gallery';
import { Alert, Button, DataStatus, Icon, IconButton, Screen } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDate } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { DiaryEntry, DiaryPhoto, Trip } from '../lib/types';

export function EntryPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const entry = useApi<DiaryEntry>(`/diary-entries/${id}`);
  const trip = useApi<Trip>(entry.data ? `/trips/${entry.data.trip_id}` : null);
  const photos = useApi<DiaryPhoto[]>(`/diary-entries/${id}/photos`);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [posting, setPosting] = useState(false);

  if (!entry.data) return <Screen back="/trips?view=diary" title="Diary entry"><DataStatus loading={entry.loading} error={entry.error} onRetry={entry.reload} /></Screen>;
  const e = entry.data;
  const mine = e.user_id === user?.id;
  const visibility = VISIBILITY.find((v) => v.value === e.visibility)!;

  async function remove() {
    if (!window.confirm(`Delete “${e.title}”? This can’t be undone.`)) return;
    setDeleting(true);
    try {
      await api(`/diary-entries/${e.id}`, { method: 'DELETE' });
      navigate('/trips?view=diary', { replace: true });
    } catch (cause) {
      setError(errorMessage(cause));
      setDeleting(false);
    }
  }

  return (
    <Screen back="/trips?view=diary" eyebrow={formatDate(e.entry_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} title={e.title}
      action={mine ? <IconButton icon="edit" label="Edit entry" onClick={() => setEditing(true)} /> : undefined}>
      <div className="row-sm wrap small muted">
        {trip.data ? <Link to={`/trips/${trip.data.id}?tab=diary`} className="pill" style={{ textDecoration: 'none' }}>{trip.data.title}</Link> : null}
        <span className="row-sm" style={{ gap: 4 }}><Icon name={visibility.icon} size={16} /> {visibility.label}</span>
        {e.posted_at ? <Link to="/friends" className="pill" style={{ textDecoration: 'none' }}>In the Wanderly feed</Link> : null}
      </div>
      {photos.data?.length ? <PhotoGallery photos={photos.data} /> : null}
      {mine && photos.data && !photos.data.length ? (
        <button type="button" className="add-photos" onClick={() => setEditing(true)}>
          <Icon name="add_a_photo" size={28} />
          <span className="small-bold">Add photos</span>
        </button>
      ) : null}
      <article className="card pre-wrap" style={{ display: 'block', fontSize: 17, lineHeight: '28px', padding: 24 }}>
        {e.content || <span className="muted">No text yet.</span>}
      </article>
      {e.place ? (
        <section className="stack-sm">
          <div className="row-sm small muted"><Icon name="location_on" size={16} /> <span><strong>{e.place.name}</strong>{e.place.address ? ` · ${e.place.address}` : ''}</span></div>
          <PlacesMap pins={[{ id: e.id, lat: e.place.lat, lng: e.place.lng, title: e.place.name, detail: e.place.address ?? undefined, icon: 'menu_book' }]} height={220} />
        </section>
      ) : null}
      <Alert error>{error}</Alert>
      {mine && !e.posted_at ? (
        <Button variant="secondary" icon="public" loading={posting} onClick={() => {
          if (!window.confirm('Post to the Wanderly feed?\n\nEvery Wanderly traveler can read this entry and see its photos, with your name and profile photo. Your trip and email stay hidden. You can take it off the feed any time by editing the entry.')) return;
          setPosting(true);
          setError(null);
          api<DiaryEntry>(`/diary-entries/${e.id}`, { method: 'PATCH', body: { visibility: 'public', in_feed: true } })
            .then(entry.setData, (cause) => setError(errorMessage(cause)))
            .finally(() => setPosting(false));
        }}>Post to the Wanderly feed</Button>
      ) : null}
      {mine ? <Button variant="danger" icon="delete" loading={deleting} onClick={remove}>Delete entry</Button> : null}
      {editing ? <EntryFormSheet trips={trip.data ? [trip.data] : []} entry={e} onClose={() => setEditing(false)} onSaved={(saved) => { entry.setData(saved); photos.reload(); }} /> : null}
    </Screen>
  );
}
