import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';
import { useAuth } from './auth';

export type Profile = {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_path: string | null;
  avatar_url: string | null;
  bio: string | null;
  private?: boolean;
  created_at?: string;
  updated_at?: string;
};

/** My profile, shared by the avatar, Passport and Profile, so a new photo shows everywhere at once. */
let state: { userId: string | null; profile: Profile | null; loaded: boolean } = { userId: null, profile: null, loaded: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function setProfile(profile: Profile | null) {
  state = { ...state, profile, loaded: true };
  emit();
}

async function load(userId: string) {
  state = { userId, profile: null, loaded: false };
  emit();
  try {
    const profile = await api<Profile | null>('/profile');
    if (state.userId === userId) setProfile(profile);
  } catch {
    if (state.userId === userId) setProfile(null);
  }
}

export function useProfile() {
  const userId = useAuth().user?.id ?? null;
  const current = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (userId && state.userId !== userId) void load(userId);
  }, [userId]);
  return current.userId === userId ? current : { userId, profile: null, loaded: false };
}
