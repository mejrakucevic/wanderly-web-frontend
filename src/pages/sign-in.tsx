import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Alert, Button, Icon, TextField } from '../components/ui';
import { errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';

export function SignInPage() {
  const { user, signIn, signUp } = useAuth();
  const location = useLocation();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { document.title = 'Sign in · Wanderly'; }, []);
  // After signing in, go back to the page that asked for it (e.g. an invite link).
  const from = (location.state as { from?: string } | null)?.from ?? '/trips';
  if (user) return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    if (isSignUp && password.length < 8) return setError('Choose a password with at least 8 characters.');
    if (isSignUp && password !== confirmation) return setError('Your passwords don’t match.');
    setBusy(true);
    try {
      await (isSignUp ? signUp : signIn)(email.trim(), password);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  function changeMode() {
    setIsSignUp((value) => !value);
    setPassword('');
    setConfirmation('');
    setError(null);
  }

  const type = showPassword ? 'text' : 'password';
  return (
    <main className="auth-page">
      <div className="auth-content">
        <header className="stack-sm">
          <div className="brand-mark"><Icon name="public" size={40} /></div>
          <span className="eyebrow" style={{ letterSpacing: 3 }}>Wanderly</span>
          <h1 className="title">{isSignUp ? 'Your next chapter.' : 'Welcome back, explorer.'}</h1>
          <p className="muted">{isSignUp ? 'Make room for new places and lasting memories.' : 'Your plans, places, and memories are waiting.'}</p>
        </header>
        <form className="form-card" onSubmit={submit} noValidate>
          <h2>{isSignUp ? 'Create your account' : 'Log in to Wanderly'}</h2>
          <TextField label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
          <TextField key={isSignUp ? 'new' : 'current'} label="Password" type={type} autoComplete={isSignUp ? 'new-password' : 'current-password'}
            placeholder={isSignUp ? 'At least 8 characters' : 'Your password'} value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
          {isSignUp ? (
            <TextField label="Confirm password" type={type} autoComplete="new-password" placeholder="Enter your password again"
              value={confirmation} onChange={(e) => setConfirmation(e.target.value)} disabled={busy} />
          ) : null}
          <button type="button" className="text-btn" aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
            {showPassword ? 'Hide password' : 'Show password'}
          </button>
          <Alert error>{error}</Alert>
          <Button type="submit" loading={busy}>{busy ? (isSignUp ? 'Creating account…' : 'Logging in…') : isSignUp ? 'Create account' : 'Log in'}</Button>
          <Button variant="secondary" disabled={busy} onClick={changeMode}>{isSignUp ? 'Already have an account? Log in' : 'New here? Create an account'}</Button>
        </form>
        <p className="small muted" style={{ textAlign: 'center' }}>A little curiosity. A world of possibilities.</p>
      </div>
    </main>
  );
}
