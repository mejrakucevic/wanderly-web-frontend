import { parseISODate, toISODate } from './format';

export function addDaysISO(iso: string, days: number): string {
  const date = parseISODate(iso) ?? new Date();
  date.setDate(date.getDate() + days);
  return toISODate(date);
}
