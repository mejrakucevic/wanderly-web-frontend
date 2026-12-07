import { describe, expect, it } from 'vitest';
import { dateInTrip, daysBetween, formatMoney, parseISODate, personName, spentIn, tripCountdown, tripPhase } from './format';

const trip = { start_date: '2027-06-01', end_date: '2027-06-07' };

describe('dates', () => {
  it('rejects impossible dates', () => {
    expect(parseISODate('2027-02-31')).toBeNull();
    expect(parseISODate('2027-02-28')).not.toBeNull();
  });

  it('knows where a trip stands', () => {
    expect(tripPhase(trip, '2027-05-31')).toBe('upcoming');
    expect(tripPhase(trip, '2027-06-03')).toBe('ongoing');
    expect(tripPhase(trip, '2027-06-08')).toBe('past');
    expect(tripCountdown(trip, '2027-05-31')).toBe('Tomorrow');
    expect(tripCountdown(trip, '2027-05-20')).toBe('In 12 days');
    expect(tripCountdown(trip, '2027-06-03')).toBe('Day 3 of 7');
    expect(tripCountdown(trip, '2027-06-08')).toBe('Ended yesterday');
    expect(daysBetween('2027-06-01', '2027-06-07')).toBe(6);
  });
});

describe('money and people', () => {
  it('adds up spending without paybacks', () => {
    expect(spentIn([
      { is_settlement: false, amount: 90, amount_in_base: 46.02 },
      { is_settlement: false, amount: 10, amount_in_base: null },
      { is_settlement: true, amount: 23.01, amount_in_base: 23.01 },
    ])).toBeCloseTo(56.02);
  });

  it('formats money and names', () => {
    expect(formatMoney(12, 'EUR')).toContain('12');
    expect(personName('ana@example.com')).toBe('ana');
    expect(personName(null)).toBe('Deleted account');
  });

  it('picks a date inside the trip', () => {
    expect(['2027-06-01', '2027-06-07']).toContain(dateInTrip(trip));
  });
});
