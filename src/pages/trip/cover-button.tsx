import { useRef, useState } from 'react';
import { Icon } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { IMAGE_TYPES } from '../../lib/image';
import { removeTripPhoto, uploadTripPhoto } from '../../lib/trip-photos';
import type { Trip } from '../../lib/types';

/**
 * Owner only: choose a new cover photo. It is uploaded into my folder of the trip and then set as
 * the cover; the API deletes the old cover file.
 */
export function CoverButton({ trip, onChanged, onError }: { trip: Trip; onChanged: (trip: Trip) => void; onError: (message: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const hasCover = Boolean(trip.cover_image_path);

  async function choose(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    onError(null);
    let path: string | null = null;
    try {
      path = await uploadTripPhoto(trip.id, file);
      const saved = await api<Trip>(`/trips/${trip.id}`, { method: 'PATCH', body: { cover_image_path: path } });
      onChanged({ ...saved, role: trip.role });
    } catch (cause) {
      if (path) void removeTripPhoto(path);
      onError(errorMessage(cause));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <>
      <button type="button" className="cover-button" disabled={busy} aria-busy={busy} onClick={() => input.current?.click()}>
        {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name={hasCover ? 'photo_camera' : 'add_a_photo'} size={18} />}
        <span>{busy ? 'Uploading…' : hasCover ? 'Change cover' : 'Add cover photo'}</span>
      </button>
      <input ref={input} type="file" accept={IMAGE_TYPES.join(',')} hidden onChange={(event) => void choose(event.target.files?.[0])} />
    </>
  );
}
