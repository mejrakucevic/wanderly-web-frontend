/**
 * Trip covers and diary photos in the API's private "trip-photos" storage. Uploads go into my own
 * folder of the trip ("<trip id>/<my id>/<file>"); the API decides who else may see a file and
 * hands out short-lived signed links (`cover_url`, a photo's `url`).
 */
import { api, uploadImage } from './api';
import { photoProblem, shrinkPhoto } from './image';

/** Sizes the photo down and uploads it into my folder of the trip; returns its path. */
export async function uploadTripPhoto(tripId: string, file: File) {
  const problem = photoProblem(file);
  if (problem) throw new Error(problem);
  const photo = await shrinkPhoto(file);
  const { path } = await uploadImage<{ path: string }>(`/storage/trip-photos?trip_id=${encodeURIComponent(tripId)}`, photo);
  return path;
}

/** Deletes one of my unused files (tidy-up when a later step fails). */
export function removeTripPhoto(path: string) {
  return api(`/storage/trip-photos/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE' }).catch(() => undefined);
}
