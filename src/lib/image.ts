/** Photo types the API stores, and the limit for profile photos (same as the app). */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
/** Trip covers and diary photos (same limits as the app). */
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const MAX_ENTRY_PHOTOS = 10;

/** Why a picked file can't be used as a profile photo, or null when it can. */
export function avatarProblem(file: { type: string; size: number }) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP photo.';
  if (file.size > AVATAR_MAX_BYTES) return 'Choose a photo of at most 5 MB.';
  return null;
}

/** Why a picked file can't be used as a trip or diary photo, or null when it can. */
export function photoProblem(file: { type: string; size: number }) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Choose JPEG, PNG or WebP photos.';
  if (file.size > PHOTO_MAX_BYTES) return 'Choose photos of at most 10 MB.';
  return null;
}

/** The size of an image scaled down (never up) so its longer side is at most `max` px. */
export function fitWithin(width: number, height: number, max: number): [number, number] {
  const scale = Math.min(1, max / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

/** Sizes a photo down for the web (longer side 2048 px) as JPEG, which also drops its EXIF data. */
export async function shrinkPhoto(file: Blob, max = 2048): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const [width, height] = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser can’t edit photos.');
  context.fillStyle = '#FFFFFF'; // transparent PNG parts
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The photo could not be read.'))), 'image/jpeg', 0.85));
}

/** The largest centred square of an image: [x, y, size]. */
export function centerSquare(width: number, height: number): [number, number, number] {
  const size = Math.min(width, height);
  return [Math.round((width - size) / 2), Math.round((height - size) / 2), size];
}

/** Crops a photo to a centred square, sized down to `size` px, as JPEG (also drops its EXIF data). */
export async function cropToSquare(file: Blob, size = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const [x, y, side] = centerSquare(bitmap.width, bitmap.height);
  const out = Math.min(size, side);
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser can’t edit photos.');
  context.drawImage(bitmap, x, y, side, side, 0, 0, out, out);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The photo could not be read.'))), 'image/jpeg', 0.9));
}
