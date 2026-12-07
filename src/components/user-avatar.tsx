import { NavLink } from 'react-router-dom';
import { useAuth } from '../lib/auth';

/** Round avatar with your first letter (a photo once you add one); opens your profile. */
export function ProfileAvatar() {
  const { user } = useAuth();
  const initial = (user?.email ?? '?')[0].toUpperCase();
  return (
    <NavLink to="/profile" className={({ isActive }) => `avatar-button ${isActive ? 'active' : ''}`} aria-label="Your profile" title="Your profile">
      <span aria-hidden="true">{initial}</span>
    </NavLink>
  );
}
