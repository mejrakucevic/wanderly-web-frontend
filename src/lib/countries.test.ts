import { describe, expect, it } from 'vitest';
import { CONTINENTS, CONTINENT_IDS, continentOf, continentProgress, countryFlag, countryName, isCountedCountry, SEARCHABLE_COUNTRIES, WORLD_COUNTRY_COUNT } from './countries';

describe('countries', () => {
  it('counts the same 195 countries as the app, each in one continent', () => {
    expect(WORLD_COUNTRY_COUNT).toBe(195);
    const all = CONTINENT_IDS.flatMap((id) => [...CONTINENTS[id].countries]);
    expect(new Set(all).size).toBe(195);
    expect(SEARCHABLE_COUNTRIES).toHaveLength(195);
    expect(all.every((code) => SEARCHABLE_COUNTRIES.some((c) => c.code === code))).toBe(true);
  });

  it('places transcontinental countries once', () => {
    expect(continentOf('RU')).toBe('europe');
    expect(continentOf('tr')).toBe('asia');
    expect(continentOf('GL')).toBeNull(); // a territory: can be marked, not counted
    expect(isCountedCountry('BA')).toBe(true);
    expect(isCountedCountry('XK')).toBe(false);
  });

  it('names countries, territories and Kosovo', () => {
    expect(countryName('ba')).toBe('Bosnia and Herzegovina');
    expect(countryName('XK')).toBe('Kosovo');
    expect(countryName('GL')).toBe('Greenland');
  });

  it('builds flag emojis from the code', () => {
    expect(countryFlag('ba')).toBe('🇧🇦');
  });

  it('works out progress per continent, ignoring territories', () => {
    const progress = continentProgress(['BA', 'rs', 'JP', 'GL']);
    expect(progress.find((c) => c.id === 'europe')).toMatchObject({ visited: 2, total: 44 });
    expect(progress.find((c) => c.id === 'asia')).toMatchObject({ visited: 1, total: 48 });
    expect(progress.reduce((sum, c) => sum + c.visited, 0)).toBe(3);
  });
});

describe('destination search', async () => {
  const { fold, matchingCountries } = await import('../components/destination-field');
  it('ignores accents and case', () => {
    expect(fold('Zürich ')).toBe('zurich');
  });
  it('puts countries that start with the text first', () => {
    expect(matchingCountries('ger')[0].label).toBe('Germany');
    expect(matchingCountries('land').map((c) => c.label)).toContain('Finland');
    expect(matchingCountries('b')).toEqual([]);
  });
});
