import { useEffect, useId, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { Place, PlaceResult } from '../lib/types';
import { Icon, IconButton } from './ui';

type Props = {
  label?: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
  /** Rank results near this point first, e.g. other pins of the trip. */
  near?: { lat: number; lng: number } | null;
  placeholder?: string;
  disabled?: boolean;
};

/**
 * Search-as-you-type for a place (via the backend's /api/places/lookup), or the chosen place with a
 * remove button. Enter searches right away with `submit=1`, which the backend may answer from its
 * backup search when the live one is down.
 */
export function PlaceField({ label = 'Place', value, onChange, near, placeholder = 'Search a hotel, museum, address…', disabled = false }: Props) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [searchStatus, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // The text the user pressed Enter on (searched at once, backup allowed).
  const [submitted, setSubmitted] = useState<string | null>(null);
  const forced = submitted !== null && submitted === query.trim();

  // Wait until typing pauses, then search; a newer search cancels the older one.
  // Under two characters there is no search, whatever the last one returned.
  const status = query.trim().length >= 2 ? searchStatus : 'idle';
  const nearLat = near?.lat;
  const nearLng = near?.lng;
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setStatus('loading');
      const bias = nearLat !== undefined && nearLng !== undefined ? `&lat=${nearLat.toFixed(4)}&lng=${nearLng.toFixed(4)}` : '';
      api<PlaceResult[]>(`/places/lookup?q=${encodeURIComponent(text)}${bias}${forced ? '&submit=1' : ''}`, { signal: controller.signal })
        .then((found) => { setResults(found); setActive(0); setOpen(true); setStatus('idle'); })
        .catch((cause: Error) => { if (cause.name !== 'AbortError') { setStatus('error'); setError(cause.message); } });
    }, forced ? 0 : 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, nearLat, nearLng, forced]);

  useEffect(() => {
    const close = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  function choose(result: PlaceResult) {
    const { kind: _kind, ...place } = result;
    onChange(place);
    setQuery('');
    setResults([]);
    setOpen(false);
  }

  if (value) {
    return (
      <div className="field">
        <span>{label}</span>
        <div className="place-chosen">
          <div className="circle-icon sm"><Icon name="location_on" size={18} /></div>
          <div className="flex">
            <div className="bold clamp-1">{value.name}</div>
            {value.address ? <div className="small muted clamp-1">{value.address}</div> : null}
          </div>
          {disabled ? null : <IconButton icon="close" label="Remove place" small onClick={() => onChange(null)} />}
        </div>
      </div>
    );
  }
  if (disabled) return null;

  const listId = `${id}-results`;
  return (
    <div className="field" ref={box}>
      <label htmlFor={id}><span className="small-bold">{label}</span></label>
      <div className="place-search">
        <label className="search">
          <Icon name="search" size={18} className="muted" />
          <input
            id={id}
            role="combobox"
            aria-expanded={open && results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length && setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (!open || !results.length)) {
                // Search now instead of sending the form.
                e.preventDefault();
                if (query.trim().length >= 2) setSubmitted(query.trim());
                return;
              }
              if (!open || !results.length) return;
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length); }
              if (e.key === 'Enter') { e.preventDefault(); choose(results[active]); }
              if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
            }}
          />
          {status === 'loading' ? <span className="spinner muted" aria-label="Searching" /> : null}
        </label>
        {open && query.trim().length >= 2 && status !== 'loading' ? (
          <ul id={listId} role="listbox" className="place-results">
            {results.length === 0 ? <li className="small muted" style={{ padding: 12 }}>No places found. Try another name or add the city.</li> : null}
            {results.map((result, index) => (
              <li key={result.provider_id} id={`${listId}-${index}`} role="option" aria-selected={index === active}
                onMouseDown={(e) => { e.preventDefault(); choose(result); }} onMouseEnter={() => setActive(index)}>
                <Icon name="location_on" size={18} className="primary-text" />
                <div className="flex">
                  <div className="clamp-1">{result.name}</div>
                  <div className="small muted clamp-1">{[result.kind?.replace(/_/g, ' '), result.address].filter(Boolean).join(' · ')}</div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {status === 'error' ? <span className="small danger-text">{error}</span> : <span className="small muted">Optional · shows the item on the trip map</span>}
    </div>
  );
}
