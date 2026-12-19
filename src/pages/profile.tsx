import { useState, type FormEvent } from 'react';
import { Card } from '../components/card';
import { Alert, Button, Screen, SectionHeader, TextField } from '../components/ui';
import { ProfilePhoto } from '../components/profile-photo';
import { AboutYou } from '../components/about-you';
import { Appearance } from '../components/appearance';
import { api, download, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { tripPhase } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { AuthResult, Country, DiaryEntry, Trip } from '../lib/types';

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const trips = useApi<Trip[]>('/trips?limit=100');
  const countries = useApi<Country[]>('/countries?limit=100');
  const entries = useApi<DiaryEntry[]>('/diary-entries?limit=100');
  const [signingOut, setSigningOut] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stat = (value: number | undefined) => (value === undefined ? '—' : value);
  const stats = [
    { label: 'Trips completed', value: stat(trips.data?.filter((t) => tripPhase(t) === 'past').length) },
    { label: 'Countries visited', value: stat(countries.data?.filter((c) => c.status === 'visited').length) },
    { label: 'Diary entries', value: stat(entries.data?.filter((e) => e.user_id === user?.id).length) },
  ];

  async function exportData() {
    setExporting(true);
    setError(null);
    try { await download('/me/export', 'wanderly-export.json'); } catch (cause) { setError(errorMessage(cause)); } finally { setExporting(false); }
  }

  return (
    <Screen eyebrow="Your travel story" title="Hello, explorer." description="See how far your curiosity takes you.">
      <Card style={{ padding: 24, gap: 16 }}>
        <span className="small-bold primary-text">Your account</span>
        <span>{user?.email}</span>
        <Button variant="secondary" loading={signingOut} onClick={() => { setSigningOut(true); void signOut(); }}>{signingOut ? 'Signing out…' : 'Sign out'}</Button>
      </Card>
      <ProfilePhoto />
      <AboutYou />
      <Appearance />
      <div className="stats">
        {stats.map(({ label, value }) => (
          <div key={label} className="stat"><strong>{value}</strong><span className="small">{label}</span></div>
        ))}
      </div>

      <ChangePassword />

      <section className="stack">
        <SectionHeader title="Your data" />
        <Card>
          <p className="small muted">Download everything you saved in Wanderly (trips, plans, spending, diary, countries) as one JSON file.</p>
          <Button variant="secondary" icon="download" loading={exporting} onClick={exportData}>Download my data</Button>
          <Alert error>{error}</Alert>
        </Card>
      </section>

      <DeleteAccount />
    </Screen>
  );
}

function ChangePassword() {
  const { replaceSession } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (next.length < 8) return setMessage({ text: 'Choose a new password with at least 8 characters.', error: true });
    setBusy(true);
    setMessage(null);
    try {
      replaceSession(await api<AuthResult>('/auth/password', { method: 'PATCH', body: { current_password: current, new_password: next } }));
      setCurrent('');
      setNext('');
      setMessage({ text: 'Password changed. You were signed out on your other devices.', error: false });
    } catch (cause) {
      setMessage({ text: errorMessage(cause), error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="stack">
      <SectionHeader title="Password" />
      <form className="panel" style={{ gap: 16 }} onSubmit={submit} noValidate>
        <TextField label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <TextField label="New password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={next} onChange={(e) => setNext(e.target.value)} />
        {message ? <Alert error={message.error}>{message.text}</Alert> : null}
        <Button type="submit" variant="secondary" loading={busy} disabled={!current || !next}>Change password</Button>
      </form>
    </section>
  );
}

function DeleteAccount() {
  const { forget } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!window.confirm('Delete your account and everything in it? This can’t be undone.')) return;
    setBusy(true);
    setError(null);
    try {
      await api('/auth/account', { method: 'DELETE', body: { password } });
      forget();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <section className="stack">
      <SectionHeader title="Delete account" />
      <Card>
        <p className="small muted">Deletes your account, your trips (for everyone in them), your diary and your countries. Download your data first if you want to keep it.</p>
        {open ? (
          <form className="stack" onSubmit={submit} noValidate>
            <TextField label="Confirm with your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Alert error>{error}</Alert>
            <Button type="submit" variant="danger" icon="delete_forever" loading={busy} disabled={!password}>Delete my account</Button>
          </form>
        ) : (
          <Button variant="danger" onClick={() => setOpen(true)}>Delete my account…</Button>
        )}
      </Card>
    </section>
  );
}
