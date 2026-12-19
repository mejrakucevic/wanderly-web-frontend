import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { setProfile, useProfile, type Profile } from '../lib/profile-store';
import { Card } from './card';
import { Alert, Button, TextArea, TextField } from './ui';

/** Name, @username and bio: shown with the posts I share to the Wanderly feed. */
export function AboutYou() {
  const { profile, loaded } = useProfile();
  if (!loaded) return null;
  // Rendered once the profile is loaded; it keeps its own state after saving.
  return <AboutYouForm profile={profile} />;
}

function AboutYouForm({ profile }: { profile: Profile | null }) {
  const { user } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [isPrivate, setPrivate] = useState(Boolean(profile?.private));
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const handle = username.trim().replace(/^@/, '');
    if (handle && !/^[A-Za-z0-9_]{3,30}$/.test(handle)) return setErrors({ username: 'Use 3–30 letters, numbers or underscores.' });
    setErrors({});
    setBusy(true);
    setMessage(null);
    try {
      const saved = await api<Profile>('/profile', { method: 'PATCH', body: { full_name: name.trim() || null, username: handle || null, bio: bio.trim() || null, private: isPrivate } });
      setProfile(saved);
      setMessage({ text: 'Saved.', error: false });
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) setErrors({ username: 'This username is taken.' });
      else if (cause instanceof ApiError && cause.details.length) setErrors({ username: cause.field('username'), name: cause.field('full_name'), bio: cause.field('bio') });
      else setMessage({ text: errorMessage(cause), error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={{ padding: 24, gap: 16 }}>
      <span className="small-bold primary-text">About you</span>
      <span className="small muted">Shown with the diary entries you post to the Wanderly feed, and on your public profile. Your email is never shown.</span>
      <form className="stack" onSubmit={save} noValidate>
        <TextField label="Name" placeholder="Ana Putnica" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={150} />
        <TextField label="Username" placeholder="ana_travels" hint="Optional · people can find you by it" value={username} onChange={(e) => setUsername(e.target.value)} error={errors.username} maxLength={31} />
        <TextArea label="Bio" placeholder="Where you love to go, how you travel…" value={bio} onChange={(e) => setBio(e.target.value)} error={errors.bio} maxLength={2000} />
        <label className="check">
          <input type="checkbox" checked={isPrivate} onChange={(e) => setPrivate(e.target.checked)} />
          <span className="stack-xs"><span className="small-bold">Private profile</span><span className="small muted">Only friends see your bio, trips, passport and posts on your profile. Others see your name and photo.</span></span>
        </label>
        {message ? <Alert error={message.error}>{message.text}</Alert> : null}
        <div className="row-sm wrap">
          <Button type="submit" loading={busy}>Save</Button>
          {user ? <Link to={`/people/${user.id}`} className="small-bold">See my public profile</Link> : null}
        </div>
      </form>
    </Card>
  );
}
