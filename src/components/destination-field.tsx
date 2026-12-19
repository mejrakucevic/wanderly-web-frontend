import { useEffect, useId, useRef, useState } from 'react';
import { api } from '../lib/api';
import { countryFlag, countryName, SEARCHABLE_COUNTRIES } from '../lib/countries';
import type { CityResult } from '../lib/types';
import { Icon, Spinner } from './ui';

/** Letters only, lower case, no accents: "Bosna i Hercegovina" finds "Bosnia", "Zürich" finds "zurich". */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

type Option = { key: string; label: string; detail: string | null; flag: string };

/** Countries whose name starts with (first) or contains the text, at most 4. */
export function matchingCountries(text: string): Option[] {
  const q = fold(text);
  if (q.length < 2) return [];
  const starts = SEARCHABLE_COUNTRIES.filter((c) => fold(c.name).startsWith(q));
  const contains = SEARCHABLE_COUNTRIES.filter((c) => !fold(c.name).startsWith(q) && fold(c.name).includes(q));
  return [...starts, ...contains].slice(0, 4).map((c) => ({ key: `country-${c.code}`, label: c.name, detail: 'Country', flag: countryFlag(c.code) }));
}

/**
 * Where the trip goes: type, then pick a city or country from the list. Free text isn't accepted,
 * so a trip always has a real place (the cover photo, story and map rely on it).
 */
export function DestinationField({ value, picked, onChange, error }: {
  value: string; picked: boolean; onChange: (value: string, picked: boolean) => void; error?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [found, setFound] = useState<{ key: string; cities: Option[]; error: string | null } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const text = value.trim();
  const forced = submitted === text;
  const key = `${text}|${forced}`;

  // Cities and towns from the API's city search, once typing pauses (Enter: at once, with the backup search).
  useEffect(() => {
    if (picked || text.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api<CityResult[]>(`/places/search?q=${encodeURIComponent(text)}${forced ? '&submit=1' : ''}`, { signal: controller.signal })
        .then((places) => setFound({ key, error: null, cities: places.slice(0, 6).map((p) => ({
          key: `city-${p.place_id}`, label: `${p.name}, ${countryName(p.country_code)}`, detail: p.region, flag: countryFlag(p.country_code),
        })) }))
        .catch((cause: Error) => { if (cause.name !== 'AbortError') setFound({ key, cities: [], error: cause.message }); });
    }, forced ? 0 : 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [text, picked, forced, key]);

  useEffect(() => {
    const close = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const current = found?.key === key ? found : null;
  const options = picked ? [] : [...matchingCountries(text), ...(current?.cities ?? [])];
  const searching = !picked && text.length >= 2 && !current;
  const listId = `${id}-options`;

  function choose(option: Option) {
    onChange(option.label, true);
    setOpen(false);
  }

  return (
    <div className="field" ref={box}>
      <label htmlFor={id}><span className="small-bold">Destination</span></label>
      <div className="place-search">
        <label className={`search${error ? ' invalid' : ''}`}>
          <Icon name={picked ? 'location_on' : 'search'} size={18} className={picked ? 'primary-text' : 'muted'} />
          <input id={id} role="combobox" aria-expanded={open && options.length > 0} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined} aria-invalid={Boolean(error)}
            autoComplete="off" placeholder="Search a city or country" value={value} maxLength={200}
            onChange={(e) => { onChange(e.target.value, false); setActive(0); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, options.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === 'Enter') {
                e.preventDefault();
                if (options[active]) choose(options[active]);
                else if (text.length >= 2) setSubmitted(text);
              }
              if (e.key === 'Escape') setOpen(false);
            }} />
          {searching ? <Spinner /> : picked && value ? (
            <button type="button" className="icon-btn sm" aria-label="Choose another destination" onClick={() => { onChange('', false); setOpen(true); }}><Icon name="close" size={16} /></button>
          ) : null}
        </label>
        {open && !picked && text.length >= 2 && (options.length || current) ? (
          <ul id={listId} role="listbox" className="place-results">
            {options.map((option, index) => (
              <li key={option.key} id={`${listId}-${index}`} role="option" aria-selected={index === active}
                onMouseEnter={() => setActive(index)} onMouseDown={(e) => { e.preventDefault(); choose(option); }}>
                <span className="flag">{option.flag}</span>
                <span className="flex stack-xs">
                  <span className="clamp-1">{option.label}</span>
                  {option.detail ? <span className="small muted clamp-1">{option.detail}</span> : null}
                </span>
              </li>
            ))}
            {!options.length && current && !current.error ? <li className="small muted" style={{ padding: 12 }}>No city or country matches “{text}”.</li> : null}
          </ul>
        ) : null}
      </div>
      {error ? <span className="small danger-text">{error}</span>
        : current?.error && !picked ? <span className="small danger-text">{current.error}</span>
          : <span className="small muted">{picked ? 'Chosen from the list.' : 'Pick a city or country from the list.'}</span>}
    </div>
  );
}
