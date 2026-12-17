import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CountryStamp } from '../components/passport/country-stamp';
import { RouteLine } from '../components/route-line';
import { Alert, Button, DataStatus, EmptyState, IconButton, Screen } from '../components/ui';
import { api, fileUrl } from '../lib/api';
import { countryFlag, countryName } from '../lib/countries';
import { useDefaultCover } from '../lib/default-cover';
import { daysBetween, formatDate, formatDateRange, todayISO } from '../lib/format';
import { useApi } from '../lib/hooks';
import { drawShareCard } from '../lib/share-card';
import { formatKm, mainCountry, routeKm, stepFor, storyRoute, uniquePlaces, type StoryPoint } from '../lib/story';
import type { Activity, DiaryEntry, DiaryPhoto, Place, Trip } from '../lib/types';

const MAX_MOMENTS = 5;
type Slide = { key: string; label: string; image?: string | null; render: () => ReactNode };
const asPoint = (place: Place | null): StoryPoint | null => (place ? { name: place.name, lat: place.lat, lng: place.lng, country_code: place.country_code ?? null } : null);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** "Relive this trip": the trip retold as full-screen pages, ending with a picture to share. */
export function StoryPage() {
  const { id = '' } = useParams();
  const trip = useApi<Trip>(`/trips/${id}`);
  const activities = useApi<Activity[]>(`/activities?trip_id=${id}&limit=100`);
  const entries = useApi<DiaryEntry[]>(`/diary-entries?trip_id=${id}&limit=100`);
  if (!trip.data || !activities.data || !entries.data) {
    const missing = trip.error && 'status' in trip.error && trip.error.status === 404;
    return (
      <Screen back={`/trips/${id}`} title="Trip story">
        {missing ? <EmptyState icon="luggage" title="This trip isn’t here anymore" description="It may have been deleted." />
          : <DataStatus loading={!trip.error} error={trip.error ?? activities.error ?? entries.error} onRetry={trip.reload} />}
      </Screen>
    );
  }
  return <Story trip={trip.data} activities={activities.data} entries={entries.data} />;
}

/** The first photo of each entry, by entry id (an entry whose photos can't load is told without them). */
function useEntryPhotos(entries: DiaryEntry[]) {
  const key = entries.map((e) => e.id).join(',');
  const [state, setState] = useState<{ key: string; photos: Record<string, string | null> } | null>(null);
  useEffect(() => {
    if (!key) return;
    let active = true;
    void Promise.all(key.split(',').map(async (entryId) => {
      const photos = await api<DiaryPhoto[]>(`/diary-entries/${entryId}/photos`).catch(() => []);
      return [entryId, fileUrl(photos[0]?.url)] as const;
    })).then((pairs) => { if (active) setState({ key, photos: Object.fromEntries(pairs) }); });
    return () => { active = false; };
  }, [key]);
  return state?.key === key ? state.photos : null;
}

function Story({ trip, activities, entries }: { trip: Trip; activities: Activity[]; entries: DiaryEntry[] }) {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const touch = useRef<number | null>(null);
  // Only what has happened: on a trip that is still going, plans for later are not part of the story.
  const today = todayISO();
  const done = activities.filter((a) => a.activity_date <= today);
  const written = entries.filter((e) => e.entry_date <= today).sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  const lastDay = trip.end_date < today ? trip.end_date : today;
  const days = Math.max(1, daysBetween(trip.start_date, lastDay) + 1);
  const route = storyRoute([
    ...done.map((a) => ({ date: a.activity_date, time: a.start_time, place: asPoint(a.place) })),
    ...written.map((e) => ({ date: e.entry_date, place: asPoint(e.place) })),
  ]);
  const places = uniquePlaces(route);
  const km = routeKm(route);
  const defaultCover = useDefaultCover(trip.destination, Boolean(trip.cover_url));
  const cover = fileUrl(trip.cover_url) ?? defaultCover?.image ?? null;
  const country = mainCountry(places) ?? defaultCover?.country_code ?? null;
  const photos = useEntryPhotos(written);
  const photoOf = (entry: DiaryEntry) => photos?.[entry.id] ?? null;
  // Moments with a photo first, then told in the order they happened.
  const moments = [...written].sort((a, b) => Number(Boolean(photoOf(b))) - Number(Boolean(photoOf(a)))).slice(0, MAX_MOMENTS)
    .sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  const stats = [
    { value: days, label: days === 1 ? 'day' : 'days' },
    ...(places.length ? [{ value: places.length, label: places.length === 1 ? 'place' : 'places' }] : []),
    ...(done.length ? [{ value: done.length, label: done.length === 1 ? 'plan done' : 'plans done' }] : []),
    ...(written.length ? [{ value: written.length, label: written.length === 1 ? 'memory' : 'memories' }] : []),
  ];
  const where = trip.destination.split(',')[0];

  const slides: Slide[] = [
    {
      key: 'cover', label: 'Cover', image: cover,
      render: () => (
        <div className="story-bottom">
          <Reveal><span className="story-kicker">THE STORY OF</span></Reveal>
          <Reveal delay={150}><h1 className="story-hero">{trip.title}</h1></Reveal>
          <Reveal delay={300}><p>{trip.destination} · {formatDateRange(trip.start_date, trip.end_date)}</p></Reveal>
          <Reveal delay={900}><p className="story-soft">Click, tap or use the arrow keys to relive it</p></Reveal>
        </div>
      ),
    },
    ...(places.length > 1 ? [{
      key: 'route', label: `You went to ${places.length} places`,
      render: () => (
        <div className="story-center">
          <Reveal><h2 className="story-heading">Your path through {where}</h2></Reveal>
          <RouteLine animated route={route} width={Math.min(window.innerWidth - 48, 420)} height={Math.min(window.innerHeight * 0.42, 420)} line="var(--primary)" dot="var(--gold)" />
          <Reveal delay={1800}><p className="story-big">{formatKm(km)}</p></Reveal>
          <Reveal delay={2000}><p className="story-soft">in a straight line, from {places[0].name} to {route[route.length - 1].name}</p></Reveal>
        </div>
      ),
    }] : []),
    {
      key: 'stats', label: 'In numbers',
      render: () => (
        <div className="story-center">
          <Reveal><h2 className="story-heading">The trip in numbers</h2></Reveal>
          {stats.map((stat, i) => (
            <Reveal key={stat.label} delay={200 + i * 180}>
              <div className="story-stat"><CountUp value={stat.value} delay={200 + i * 180} /><span>{stat.label}</span></div>
            </Reveal>
          ))}
        </div>
      ),
    },
    ...moments.map((entry) => ({
      key: entry.id, label: entry.title, image: photoOf(entry),
      render: () => (
        <div className={photoOf(entry) ? 'story-bottom' : 'story-center'}>
          <Reveal><span className="small-bold gold-text">{formatDate(entry.entry_date, { weekday: 'long', day: 'numeric', month: 'long' })}</span></Reveal>
          <Reveal delay={150}><h2 className="story-heading">{entry.title}</h2></Reveal>
          {entry.content ? <Reveal delay={300}><p className={`story-text pre-wrap${photoOf(entry) ? ' short' : ''}`}>{entry.content}</p></Reveal> : null}
        </div>
      ),
    })),
    ...(country ? [{
      key: 'stamp', label: `${countryName(country)} stamp`,
      render: () => (
        <div className="story-center">
          <Reveal><h2 className="story-heading">Stamped in your passport</h2></Reveal>
          <div className="story-passport-page"><CountryStamp code={country} visitedAt={trip.start_date} delay={600} onOpen={() => navigate('/passport')} /></div>
        </div>
      ),
    }] : []),
    {
      key: 'share', label: 'Share',
      render: () => <ShareCard trip={trip} cover={cover} country={country} route={route} places={places.length} km={km} stats={stats} />,
    },
  ];
  const current = Math.min(index, slides.length - 1);
  const slide = slides[current];
  const close = () => navigate(`/trips/${trip.id}`);
  const go = (step: number) => setIndex((i) => Math.max(0, Math.min(slides.length - 1, i + step)));

  // Arrow keys and Escape (the share page's buttons keep their own keys).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      else if (event.key === 'ArrowLeft') go(-1);
      else if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const last = current === slides.length - 1;
  return (
    <div className="story" role="dialog" aria-modal="true" aria-label={`The story of ${trip.title}`}>
      <div key={slide.key} className="story-page"
        onClick={last ? undefined : (event) => go(stepFor(event.clientX, window.innerWidth))}
        onTouchStart={(event) => { touch.current = event.touches[0].clientX; }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          if (start === null) return;
          const dx = event.changedTouches[0].clientX - start;
          if (Math.abs(dx) > 50) { event.preventDefault(); go(dx < 0 ? 1 : -1); }
        }}>
        {slide.image ? <><img src={slide.image} alt="" className="story-image" /><div className="story-shade" /></> : null}
        <div className="story-content">{slide.render()}</div>
        <span className="visually-hidden" aria-live="polite">Page {current + 1} of {slides.length}: {slide.label}</span>
      </div>
      <div className="story-top">
        <div className="story-bars" aria-hidden="true">
          {slides.map((s, i) => <span key={s.key} className={i <= current ? 'on' : ''} />)}
        </div>
        <div className="row-sm" style={{ justifyContent: 'flex-end' }}>
          {current > 0 ? <IconButton icon="chevron_left" label="Previous page" onClick={() => go(-1)} /> : null}
          {!last ? <IconButton icon="chevron_right" label="Next page" onClick={() => go(1)} /> : null}
          <IconButton icon="close" label="Close story" onClick={close} />
        </div>
      </div>
    </div>
  );
}

const Reveal = ({ delay = 0, children }: { delay?: number; children: ReactNode }) => (
  <div className="fade-in-up" style={{ animationDelay: `${delay}ms` } as CSSProperties}>{children}</div>
);

/** Counts from 0 to `value` in well under a second (shows it at once with "reduce motion"). */
function CountUp({ value, delay }: { value: number; delay: number }) {
  const [shown, setShown] = useState(() => (reducedMotion() ? value : 0));
  useEffect(() => {
    if (reducedMotion()) return;
    const started = Date.now() + delay;
    const timer = window.setInterval(() => {
      const part = Math.max(0, Math.min(1, (Date.now() - started) / 700));
      setShown(Math.round(value * part));
      if (part === 1) window.clearInterval(timer);
    }, 40);
    return () => window.clearInterval(timer);
  }, [value, delay]);
  return <strong className="story-stat-value" aria-label={String(value)}>{shown}</strong>;
}

/** The last page: a picture of the trip to share or download. No diary text, costs or other people's names. */
function ShareCard({ trip, cover, country, route, places, km, stats }: {
  trip: Trip; cover: string | null; country: string | null; route: StoryPoint[]; places: number; km: number; stats: { value: number; label: string }[];
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const facts = [...stats.slice(0, 2).map((s) => `${s.value} ${s.label}`), ...(places > 1 ? [formatKm(km)] : [])].join('  ·  ');
  const dates = formatDateRange(trip.start_date, trip.end_date);
  const fileName = `${trip.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'trip'}.png`;
  const canShareFiles = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'x.png', { type: 'image/png' })] });

  async function share(mode: 'share' | 'download') {
    setBusy(true);
    setError(null);
    try {
      const style = getComputedStyle(document.documentElement);
      const blob = await drawShareCard({ cover, title: trip.title, place: trip.destination, dates, facts, route: places > 1 ? route : [], country },
        { passport: style.getPropertyValue('--passport').trim() || '#5B2E91', gold: style.getPropertyValue('--gold').trim() || '#E8C77A' });
      const file = new File([blob], fileName, { type: 'image/png' });
      if (mode === 'share') {
        await navigator.share({ files: [file], title: trip.title }).catch((cause: Error) => { if (cause.name !== 'AbortError') throw cause; });
      } else {
        const url = URL.createObjectURL(blob);
        Object.assign(document.createElement('a'), { href: url, download: fileName }).click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The picture could not be made.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="story-center fade-in-up">
      <div className="share-card" style={cover ? { backgroundImage: `linear-gradient(rgba(26, 16, 38, .55), rgba(26, 16, 38, .55)), url("${cover}")` } : undefined}>
        <div className="share-card-top">
          <span className="story-kicker">WANDERLY</span>
          {country ? <span className="share-card-flag">{countryFlag(country)}</span> : null}
        </div>
        {places > 1 ? <RouteLine route={route} width={260} height={170} line="#FFFFFF" dot="var(--gold)" /> : null}
        <div className="stack-xs">
          <strong className="share-card-title">{trip.title}</strong>
          <span className="small">{trip.destination} · {dates}</span>
          <span className="small-bold gold-text">{facts}</span>
        </div>
      </div>
      <Alert error>{error}</Alert>
      <div className="row-sm wrap" style={{ justifyContent: 'center' }}>
        {canShareFiles ? <Button icon="share" loading={busy} onClick={() => void share('share')}>Share picture</Button> : null}
        <Button icon="download" variant={canShareFiles ? 'secondary' : 'primary'} disabled={busy} loading={busy && !canShareFiles} onClick={() => void share('download')}>Download picture</Button>
      </div>
    </div>
  );
}
