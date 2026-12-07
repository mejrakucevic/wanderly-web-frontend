import { NavLink } from 'react-router-dom';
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

/** Round avatar at the top left; opens my profile. */
export function ProfileAvatar() {
  return (
    <NavLink to="/profile" className={({ isActive }) => `avatar-button ${isActive ? 'active' : ''}`} aria-label="Your profile" title="Your profile">
      <UserAvatar />
    </NavLink>
  );
}
