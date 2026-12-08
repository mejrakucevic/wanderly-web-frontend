import { describe, expect, it } from 'vitest';
import { CONTINENTS, CONTINENT_IDS, countryPosition } from './countries';

describe('capitals', () => {
  it('know where every counted country’s capital is (city search ranks near it)', () => {
    expect(countryPosition('ba')).toEqual({ latitude: 43.86, longitude: 18.41 });
    const missing = CONTINENT_IDS.flatMap((id) => [...CONTINENTS[id].countries]).filter((code) => !countryPosition(code));
    expect(missing).toEqual([]);
    expect(countryPosition('GL')).toBeNull();
  });
});
