import { useMemo, useState } from 'react';
import { api } from './api';
import type { CountryStatus } from '../components/world-map';
import { useApi } from './hooks';
import type { Country } from './types';

/** My visited and wishlist countries, with actions that update the list right away. */
export function useCountries() {
  const state = useApi<Country[]>('/countries');
  const [saving, setSaving] = useState<string | null>(null);
  const countries = useMemo(() => state.data ?? [], [state.data]);
  const statuses = useMemo(() => Object.fromEntries(countries.map((c) => [c.country_code, c.status])) as Record<string, CountryStatus>, [countries]);

  /** Marks a country; choosing the status it already has removes it from my lists. */
  async function toggle(code: string, status: CountryStatus) {
    const existing = countries.find((c) => c.country_code === code);
    setSaving(code);
    try {
      if (existing?.status === status) {
        await api(`/countries/${existing.id}`, { method: 'DELETE' });
        state.setData((current) => (current ?? []).filter((c) => c.id !== existing.id));
      } else if (existing) {
        const updated = await api<Country>(`/countries/${existing.id}`, { method: 'PATCH', body: { status } });
        state.setData((current) => (current ?? []).map((c) => (c.id === existing.id ? updated : c)));
      } else {
        const created = await api<Country>('/countries', { method: 'POST', body: { country_code: code, status } });
        state.setData((current) => [created, ...(current ?? [])]);
      }
    } finally {
      setSaving(null);
    }
  }

  return { ...state, countries, statuses, toggle, saving };
}
