import { describe, expect, it } from 'vitest';
import { STAMP_INK, stampLook } from './country-stamp';
import { createdFromId, machineReadable } from './identity-page';

describe('passport stamps', () => {
  it('give each country the same tilt (−8°…8°) and shape every time, like the app', () => {
    const hash = (code: string) => [...code].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7);
    for (const code of ['BA', 'PT', 'JP', 'US', 'NZ']) {
      const look = stampLook(code);
      expect(look).toEqual(stampLook(code));
      expect(look.tilt).toBeGreaterThanOrEqual(-8);
      expect(look.tilt).toBeLessThanOrEqual(8);
      expect(look).toEqual({ tilt: (hash(code) % 17) - 8, round: hash(code) % 2 === 0 });
    }
  });

  it('use the app’s ink per continent', () => {
    expect(STAMP_INK).toEqual({ europe: '#8FB8FF', asia: '#FF8F86', africa: '#F5C45A', northAmerica: '#7EDDAA', southAmerica: '#C9A2FF', oceania: '#62D5E3' });
  });
});

describe('passport data page', () => {
  it('reads "traveller since" from the account ID', () => {
    expect(createdFromId('6750f0c0aaaaaaaaaaaaaaaa')).toBe('2024-12-05');
  });

  it('prints two machine-readable lines of 30 characters', () => {
    const lines = machineReadable('6750f0c0aaaaaaaaaaaaaaaa', 'Ana Marić', 7);
    expect(lines).toEqual(['P<WNDANA<MARI<<<<<<<<<<<<<<<<<', '6750F0C0A<007<WANDERLY<<<<<<<<']);
    expect(lines.every((line) => line.length === 30)).toBe(true);
  });
});
