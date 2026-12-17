import { describe, expect, it } from 'vitest';
import { formatKm, mainCountry, projectRoute, routeKm, stepFor, storyRoute, uniquePlaces } from './story';

// Ported from the app's tests/story.test.mjs.
const hotel = { name: 'Hotel', lat: 50.0875, lng: 14.4213, country_code: 'CZ' };
const castle = { name: 'Castle', lat: 50.0911, lng: 14.4016, country_code: 'CZ' };
const dresden = { name: 'Dresden', lat: 51.0504, lng: 13.7373, country_code: 'DE' };

describe('trip story', () => {
  it('follows dates and times and skips repeats', () => {
    const route = storyRoute([
      { date: '2026-12-03', place: dresden },
      { date: '2026-12-01', time: '15:00', place: castle },
      { date: '2026-12-01', time: '09:00', place: hotel },
      { date: '2026-12-01', time: '10:00', place: hotel },
      { date: '2026-12-02', place: hotel },
      { date: '2026-12-02', place: null },
    ]);
    expect(route.map((p) => p.name)).toEqual(['Hotel', 'Castle', 'Hotel', 'Dresden']);
    expect(uniquePlaces(route)).toHaveLength(3);
    expect(mainCountry(route)).toBe('CZ');
    expect(mainCountry([])).toBeNull();
    const km = routeKm(route);
    expect(km).toBeGreaterThan(115); // Prague to Dresden is about 118 km
    expect(km).toBeLessThan(130);
    expect(routeKm([hotel])).toBe(0);
    expect(formatKm(0.42)).toBe('400 m');
    expect(formatKm(1234.4)).toBe('1,234 km');
  });

  it('keeps the drawn route in its box, also for one place or across the date line', () => {
    const inside = (points: { x: number; y: number }[]) => points.every((p) => p.x >= 19.9 && p.x <= 280.1 && p.y >= 19.9 && p.y <= 180.1);
    expect(inside(projectRoute([hotel, castle, dresden], 300, 200, 20))).toBe(true);
    expect(projectRoute([hotel], 300, 200, 20)).toEqual([{ x: 150, y: 100 }]);
    expect(inside(projectRoute([{ ...hotel, lat: 10 }, { ...castle, lat: 10 }], 300, 200, 20))).toBe(true);
    const [fiji, samoa] = projectRoute([{ name: 'Fiji', lat: -18, lng: 178 }, { name: 'Samoa', lat: -14, lng: -172 }], 300, 200, 20);
    expect(samoa.x).toBeGreaterThan(fiji.x);
    expect(samoa.x - fiji.x).toBeLessThanOrEqual(260.1);
  });

  it('goes back on the left 28% of the page', () => {
    expect(stepFor(100, 1000)).toBe(-1);
    expect(stepFor(281, 1000)).toBe(1);
  });
});
