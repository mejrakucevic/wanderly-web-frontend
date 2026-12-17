import { describe, expect, it } from 'vitest';
import { addMonthsISO, capsuleCountdown, capsuleSummary, openingChoices } from './capsules';

describe('time capsules', () => {
  it('adds months and keeps the end of the month', () => {
    expect(addMonthsISO('2026-12-17', 12)).toBe('2027-12-17');
    expect(addMonthsISO('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonthsISO('2026-08-31', 6)).toBe('2027-02-28');
  });
  it('counts down like the app', () => {
    expect(capsuleCountdown('2026-12-18', '2026-12-17')).toBe('Opens tomorrow');
    expect(capsuleCountdown('2027-01-20', '2026-12-17')).toBe('Opens in 34 days');
    expect(capsuleCountdown('2027-12-12', '2026-12-17')).toBe('Opens in 12 months');
    expect(capsuleCountdown('2031-12-17', '2026-12-17')).toBe('Opens in 5 years');
  });
  it('offers the trip anniversary only while it is ahead', () => {
    expect(openingChoices('2026-12-17', '2026-06-05').map((c) => c.label)).toEqual(['In 6 months', 'In a year', 'Trip anniversary', 'In 5 years']);
    expect(openingChoices('2026-12-17', '2025-06-05').map((c) => c.label)).toEqual(['In 6 months', 'In a year', 'In 5 years']);
  });
  it('sums up the capsules for the Diary tab', () => {
    expect(capsuleSummary([]).text).toBe('Seal a message for your future selves');
    expect(capsuleSummary([{ is_open: false }, { is_open: false }]).text).toBe('2 sealed, waiting for their day');
    expect(capsuleSummary([{ is_open: true }, { is_open: false }]).text).toBe('1 open and ready to read');
  });
});
