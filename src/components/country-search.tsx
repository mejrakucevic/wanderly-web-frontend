import { useState } from 'react';
import { countryFlag, SEARCHABLE_COUNTRIES } from '../lib/countries';
import { Icon } from './ui';

/** Type a country name and pick it from the list (works for tiny countries the map can't show). */
export function CountrySearch({ onPick, statuses }: { onPick: (code: string, name: string) => void; statuses: Record<string, string> }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const text = query.trim().toLowerCase();
  const results = text ? SEARCHABLE_COUNTRIES.filter((c) => c.name.toLowerCase().includes(text) || c.code.toLowerCase() === text).slice(0, 8) : [];
  const pick = (index: number) => {
    const country = results[index];
    if (!country) return;
    onPick(country.code, country.name);
    setQuery('');
  };
  return (
    <div className="place-search">
      <label className="search map-search">
        <Icon name="search" size={18} className="muted" />
        <input type="search" role="combobox" aria-expanded={results.length > 0} aria-controls="country-results" aria-autocomplete="list"
          aria-label="Search countries" placeholder="Search countries" value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === 'Enter') { e.preventDefault(); pick(active); }
            if (e.key === 'Escape') setQuery('');
          }} />
      </label>
      {results.length ? (
        <ul id="country-results" role="listbox" className="place-results">
          {results.map((country, index) => (
            <li key={country.code} role="option" aria-selected={index === active} onMouseEnter={() => setActive(index)}
              onMouseDown={(e) => { e.preventDefault(); pick(index); }}>
              <span className="flag">{countryFlag(country.code)}</span>
              <span className="flex">{country.name}</span>
              {statuses[country.code] ? <span className="small muted">{statuses[country.code] === 'visited' ? 'Been there' : 'Want to go'}</span> : null}
            </li>
          ))}
        </ul>
      ) : text ? <ul className="place-results"><li className="small muted">No country matches “{query.trim()}”.</li></ul> : null}
    </div>
  );
}
