import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from './api';
import type { AuthResult, User } from './types';

type AuthState = {
  user: User | null;
  /** True while a saved token is being checked on page load. */
  restoring: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** After a password change the server sends a new token; old ones stop working. */
  replaceSession: (result: AuthResult) => void;
  forget: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(() => Boolean(tokenStore.get()));

  const forget = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(forget);
    if (!tokenStore.get()) return;
    api<User>('/me')
      .then(setUser)
      .catch(() => forget())
      .finally(() => setRestoring(false));
    return () => setUnauthorizedHandler(null);
  }, [forget]);

  const replaceSession = useCallback((result: AuthResult) => {
    tokenStore.set(result.session.access_token);
    setUser(result.user);
  }, []);

  const value = useMemo<AuthState>(() => ({
    user,
    restoring,
    replaceSession,
    forget,
    signIn: async (email, password) => replaceSession(await api<AuthResult>('/auth/login', { method: 'POST', body: { email, password }, auth: false })),
    signUp: async (email, password) => replaceSession(await api<AuthResult>('/auth/register', { method: 'POST', body: { email, password }, auth: false })),
    signOut: async () => {
      // Revokes this token on the server; sign out locally even if that fails.
      await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
      forget();
    },
  }), [user, restoring, replaceSession, forget]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
