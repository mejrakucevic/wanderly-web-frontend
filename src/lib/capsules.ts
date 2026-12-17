import { daysBetween, parseISODate, toISODate } from './format';

/** A trip's time capsule (GET /api/trips/:id/capsules). `notes` is null while it is sealed. */
export type CapsuleAuthor = { user_id: string; name: string | null };
export type CapsuleNote = CapsuleAuthor & { id: string; message: string; has_photo: boolean; photo_url: string | null; created_at: string };
export type Capsule = {
  id: string; title: string; opens_on: string; is_open: boolean; created_at: string;
  can_delete: boolean; i_added: boolean; authors: CapsuleAuthor[]; notes: CapsuleNote[] | null;
};

export const DEFAULT_CAPSULE_TITLE = 'To our future selves';

/** "YYYY-MM-DD" plus whole months (end of month kept: Jan 31 + 1 month = Feb 28). */
export function addMonthsISO(iso: string, months: number) {
  const date = parseISODate(iso) ?? new Date();
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, last));
  return toISODate(date);
}

/** "Opens tomorrow", "Opens in 12 days", "Opens in 12 months", "Opens in 5 years" (like the app). */
export function capsuleCountdown(opensOn: string, today: string) {
  const days = daysBetween(today, opensOn);
  if (days <= 0) return 'Opens very soon';
  if (days === 1) return 'Opens tomorrow';
  if (days < 60) return `Opens in ${days} days`;
  const months = Math.round(days / 30.4);
  return months < 24 ? `Opens in ${months} months` : `Opens in ${Math.round(days / 365)} years`;
}

/** The quick choices for the opening day; the trip anniversary only while it is still ahead. */
export function openingChoices(today: string, tripEnd?: string) {
  const anniversary = tripEnd ? addMonthsISO(tripEnd, 12) : null;
  return [
    { value: addMonthsISO(today, 6), label: 'In 6 months' },
    { value: addMonthsISO(today, 12), label: 'In a year' },
    ...(anniversary && anniversary > today ? [{ value: anniversary, label: 'Trip anniversary' }] : []),
    { value: addMonthsISO(today, 60), label: 'In 5 years' },
  ];
}

/** The card on the Diary tab: how many are ready or still waiting. */
export function capsuleSummary(capsules: Pick<Capsule, 'is_open'>[]) {
  const open = capsules.filter((c) => c.is_open).length;
  const sealed = capsules.length - open;
  if (open > 0) return { open, text: `${open} open and ready to read` };
  if (sealed > 0) return { open, text: `${sealed} sealed, waiting for ${sealed === 1 ? 'its' : 'their'} day` };
  return { open, text: 'Seal a message for your future selves' };
}
