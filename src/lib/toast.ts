import { useSyncExternalStore } from 'react';

/** Short messages that outlive the form or page that raised them (e.g. "Entry saved, photos not added"). */
export type Toast = { id: number; text: string; error: boolean };
let toasts: Toast[] = [];
let next = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function dismissToast(id: number) {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

/** Shows a message for a few seconds (longer for errors). */
export function showToast(text: string, { error = false } = {}) {
  const id = next++;
  toasts = [...toasts, { id, text, error }];
  emit();
  window.setTimeout(() => dismissToast(id), error ? 9000 : 4000);
}

export function useToasts() {
  return useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => toasts);
}
