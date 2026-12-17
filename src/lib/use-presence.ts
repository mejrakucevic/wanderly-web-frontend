import { useEffect, useState } from 'react';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Keeps items that just disappeared for `ms` more, marked `leaving`, so they can fade out
 * instead of vanishing (not with "reduce motion"). Items are matched by `keyOf`.
 */
export function usePresence<T>(items: T[], keyOf: (item: T) => string, ms = 180) {
  const signature = items.map(keyOf).join('\u0001');
  const [previous, setPrevious] = useState({ signature, items });
  const [leaving, setLeaving] = useState<{ item: T; index: number }[]>([]);
  if (previous.signature !== signature) {
    // Adjusting state while rendering, when the list changed (React's documented pattern).
    const keys = new Set(items.map(keyOf));
    const gone = reducedMotion() ? [] : previous.items.map((item, index) => ({ item, index })).filter(({ item }) => !keys.has(keyOf(item)));
    setPrevious({ signature, items });
    setLeaving((now) => [...now.filter(({ item }) => !keys.has(keyOf(item))), ...gone]);
  }
  useEffect(() => {
    if (!leaving.length) return;
    const timer = window.setTimeout(() => setLeaving([]), ms);
    return () => window.clearTimeout(timer);
  }, [leaving, ms]);
  const shown = items.map((item) => ({ item, leaving: false }));
  for (const { item, index } of leaving) shown.splice(Math.min(index, shown.length), 0, { item, leaving: true });
  return shown;
}
