import { useSyncExternalStore } from 'react';

/**
 * Dark, light, or follow the computer (System, the default). The choice is kept in this browser;
 * index.html applies it before the first paint so the page never flashes the other theme.
 */
export type ThemeChoice = 'system' | 'dark' | 'light';
const KEY = 'wanderly.theme';
const media = () => window.matchMedia('(prefers-color-scheme: light)');
const listeners = new Set<() => void>();

export function themeChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(KEY);
    return stored === 'dark' || stored === 'light' ? stored : 'system';
  } catch {
    return 'system';
  }
}

export const resolvedTheme = (choice = themeChoice()): 'dark' | 'light' => (choice === 'system' ? (media().matches ? 'light' : 'dark') : choice);

function apply() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#FBF8FF' : '#1D1326');
  listeners.forEach((listener) => listener());
}

export function setThemeChoice(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, choice);
  } catch { /* private mode: applies to this visit only */ }
  current = choice;
  apply();
}

let current = typeof window === 'undefined' ? 'system' : themeChoice();
if (typeof window !== 'undefined') media().addEventListener('change', () => { if (current === 'system') apply(); });

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** The choice (for the switch) and the theme in use (for the map's colors). */
export function useTheme() {
  const choice = useSyncExternalStore(subscribe, () => current);
  const resolved = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  return { choice, resolved };
}
