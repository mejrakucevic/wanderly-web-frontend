import { Link } from 'react-router-dom';
import { formatDateRange, parseISODate, tripCountdown, tripPhase } from '../lib/format';
import type { DiaryEntry, Trip } from '../lib/types';
import { coverFor, TripCover } from './trip-cover';
import { Icon } from './ui';

export function TripCard({ trip, compact = false }: { trip: Trip; compact?: boolean }) {
  const phase = tripPhase(trip);
  return (
    <Link to={`/trips/${trip.id}`} className="card" style={compact ? { paddingBlock: 16 } : undefined}>
      {compact ? null : <TripCover id={trip.id} destination={trip.destination} coverUrl={trip.cover_url} destinationPhoto label={phase === 'ongoing' ? 'Happening now' : undefined} />}
      <div className="row-sm" style={{ paddingInline: 4 }}>
        <div className="flex">
          <div className="row-sm">
            <strong className="clamp-1" style={{ fontSize: 18, lineHeight: '24px' }}>{trip.title}</strong>
            {trip.role !== 'owner' ? <span className="pill" title="Shared with you">{trip.role}</span> : null}
          </div>
          <div className="row-sm small muted" style={{ gap: 4 }}>
            <Icon name="calendar_today" size={14} />
            <span>{compact ? `${trip.destination} · ` : ''}{formatDateRange(trip.start_date, trip.end_date)}</span>
          </div>
        </div>
        <span className={`small-bold ${phase === 'past' ? 'muted' : 'primary-text'}`}>{tripCountdown(trip)}</span>
      </div>
    </Link>
  );
}

export function EntryCard({ entry, tripTitle }: { entry: DiaryEntry; tripTitle?: string }) {
  const date = parseISODate(entry.entry_date);
  const cover = coverFor(entry.trip_id);
  return (
    <Link to={`/diary/${entry.id}`} className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <div className="entry-date" style={{ background: cover.background, color: cover.text }}>
        <strong>{date?.getDate() ?? '–'}</strong>
        <span>{date?.toLocaleDateString(undefined, { month: 'short' }) ?? ''}</span>
      </div>
      <div className="flex" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {tripTitle ? <span className="small primary-text clamp-1">{tripTitle}</span> : null}
        <strong className="clamp-1">{entry.title}</strong>
        <span className="small muted clamp-2">{entry.content}</span>
      </div>
      {entry.visibility !== 'private' ? <Icon name={entry.visibility === 'public' ? 'public' : 'group'} size={18} className="muted" /> : null}
    </Link>
  );
}
