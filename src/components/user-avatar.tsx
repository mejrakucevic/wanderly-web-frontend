import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './ui';
import { fileUrl } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useProfile } from '../lib/profile-store';

/** My profile photo, or my first letter on violet. */
export function UserAvatar({ className = '' }: { className?: string }) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const photo = fileUrl(profile?.avatar_url);
  const initial = (profile?.full_name || user?.email || '?')[0].toUpperCase();
  return photo
    ? <img className={className} src={photo} alt="" />
    : <span className={`${className} avatar-initial`} aria-hidden="true">{initial}</span>;
}

/** Round avatar at the top left: a small menu with my email, Profile and Sign out. */
export function ProfileAvatar() {
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape); };
  }, [open]);
  return (
    <div className="account-menu" ref={box}>
      <button type="button" className={`avatar-button ${location.pathname === '/profile' ? 'active' : ''}`} aria-label="Your account" title="Your account"
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <UserAvatar />
      </button>
      {open ? (
        <div className="dots-menu-list account-menu-list fade-in" role="menu">
          <div className="account-menu-who">
            <span className="small-bold clamp-1">{profile?.full_name || 'Signed in as'}</span>
            <span className="small muted clamp-1">{user?.email}</span>
          </div>
          <button type="button" role="menuitem" className="dots-menu-item" onClick={() => { setOpen(false); navigate('/profile'); }}>
            <Icon name="account_circle" size={18} />Profile
          </button>
          <button type="button" role="menuitem" className="dots-menu-item danger" disabled={leaving}
            onClick={() => { setLeaving(true); void signOut(); }}>
            <Icon name="logout" size={18} />{leaving ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
