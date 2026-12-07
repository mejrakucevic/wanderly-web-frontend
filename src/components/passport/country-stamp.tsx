import { continentOf, countryFlag, countryName, type ContinentId } from '../../lib/countries';
import { formatDate } from '../../lib/format';

/** Ink color per continent, so a page of stamps reads at a glance (same as the app). */
export const STAMP_INK: Record<ContinentId, string> = {
  europe: '#8FB8FF',
  asia: '#FF8F86',
  africa: '#F5C45A',
  northAmerica: '#7EDDAA',
  southAmerica: '#C9A2FF',
  oceania: '#62D5E3',
};

/** Same country, same tilt and shape every time (same hash as the app). */
export function stampLook(code: string) {
  const hash = [...code].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7);
  return { tilt: (hash % 17) - 8, round: hash % 2 === 0 };
}

/** A passport stamp for a visited country, pressed on after `delay` ms. */
export function CountryStamp({ code, visitedAt, delay, onOpen }: { code: string; visitedAt: string | null; delay: number; onOpen: () => void }) {
  const { tilt, round } = stampLook(code);
  const continent = continentOf(code);
  const ink = continent ? STAMP_INK[continent] : '#C7B8DA';
  const name = countryName(code);
  const date = visitedAt ? formatDate(visitedAt, { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : 'VISITED';
  return (
    <button type="button" className="stamp-cell" onClick={onOpen} aria-label={`${name} stamp, ${date.toLowerCase()}. Show on the map`}>
      <span className={`stamp ${round ? 'round' : 'square'}`}
        style={{ '--ink': ink, '--tilt': `${tilt}deg`, animationDelay: `${delay}ms` } as React.CSSProperties}>
        <span className="stamp-code">{code}</span>
        <span className="stamp-flag">{countryFlag(code)}</span>
        <span className="stamp-name">{name.toUpperCase()}</span>
        <span className="stamp-date">{date}</span>
      </span>
    </button>
  );
}
