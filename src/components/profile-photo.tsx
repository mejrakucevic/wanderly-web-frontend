import { useRef, useState } from 'react';
import { api, errorMessage, uploadImage } from '../lib/api';
import { avatarProblem, cropToSquare, IMAGE_TYPES } from '../lib/image';
import { setProfile, useProfile, type Profile } from '../lib/profile-store';
import { Card } from './card';
import { Alert, Button } from './ui';
import { UserAvatar } from './user-avatar';

/**
 * Add, change or remove my profile photo: JPEG, PNG or WebP up to 5 MB, cropped to a square in
 * the browser, uploaded to my private folder, then set on my profile (the old file is deleted).
 */
export function ProfilePhoto() {
  const { profile } = useProfile();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasPhoto = Boolean(profile?.avatar_path);

  async function choose(file: File | undefined) {
    if (!file) return;
    const problem = avatarProblem(file);
    if (problem) return setError(problem);
    setBusy('upload');
    setError(null);
    try {
      const square = await cropToSquare(file);
      const { path } = await uploadImage<{ path: string }>('/storage/avatars', square);
      setProfile(await api<Profile>('/profile', { method: 'PATCH', body: { avatar_path: path } }));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
      if (input.current) input.current.value = '';
    }
  }

  async function remove() {
    if (!window.confirm('Remove your profile photo?')) return;
    setBusy('remove');
    setError(null);
    try {
      setProfile(await api<Profile>('/profile', { method: 'PATCH', body: { avatar_path: null } }));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card style={{ padding: 24, gap: 16 }}>
      <span className="small-bold primary-text">Profile photo</span>
      <div className="row wrap">
        <div className="profile-photo"><UserAvatar /></div>
        <div className="stack-sm flex">
          <span className="small muted">Shown at the top of every page and in your passport. JPEG, PNG or WebP, at most 5 MB; it is cropped to a square.</span>
          <div className="row-sm wrap">
            <Button small icon={hasPhoto ? 'photo_camera' : 'add_a_photo'} loading={busy === 'upload'} disabled={busy !== null} onClick={() => input.current?.click()}>
              {hasPhoto ? 'Change photo' : 'Add photo'}
            </Button>
            {hasPhoto ? <Button small variant="danger" icon="delete" loading={busy === 'remove'} disabled={busy !== null} onClick={() => void remove()}>Remove</Button> : null}
          </div>
        </div>
      </div>
      <input ref={input} type="file" accept={IMAGE_TYPES.join(',')} hidden aria-label="Choose a profile photo" onChange={(e) => void choose(e.target.files?.[0])} />
      <Alert error>{error}</Alert>
    </Card>
  );
}
