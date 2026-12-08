import { useState } from 'react';
import { api } from './api';
import { useApi } from './hooks';
import type { City, CityResult } from './types';

/** My cities (all countries), with actions that update the list right away. */
export function useCities() {
  const state = useApi<City[]>('/cities');
  const [saving, setSaving] = useState<string | null>(null);
  const cities = state.data ?? [];

  async function run<T>(id: string, action: () => Promise<T>) {
    setSaving(id);
    try {
      return await action();
    } finally {
      setSaving(null);
    }
  }

  return {
    ...state,
    cities,
    saving,
    add: (place: CityResult, status: City['status']) => run(place.place_id, async () => {
      const city = await api<City>('/cities', { method: 'POST', body: { ...place, status } });
      state.setData((current) => [...(current ?? []), city].sort((a, b) => a.name.localeCompare(b.name)));
      return city;
    }),
    setStatus: (id: string, status: City['status']) => run(id, async () => {
      const city = await api<City>(`/cities/${id}`, { method: 'PATCH', body: { status } });
      state.setData((current) => (current ?? []).map((c) => (c.id === id ? city : c)));
    }),
    remove: (id: string) => run(id, async () => {
      await api(`/cities/${id}`, { method: 'DELETE' });
      state.setData((current) => (current ?? []).filter((c) => c.id !== id));
    }),
  };
}
export type CitiesState = ReturnType<typeof useCities>;
