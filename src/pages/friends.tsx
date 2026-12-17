import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PersonAvatar } from '../components/person-avatar';
import { PostCard } from '../components/post-card';
import { EntryFormSheet } from '../components/entry-form';
import { UserAvatar } from '../components/user-avatar';
import { Alert, Button, EmptyState, Icon, IconButton, Screen, Segmented, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { useApi } from '../lib/hooks';
import type { Person, Trip } from '../lib/types';
import { useFeed } from '../lib/use-feed';

const VIEWS = [
  { value: 'feed', label: 'Feed' },
  { value: 'people', label: 'People' },
] as const;
type View = (typeof VIEWS)[number]['value'];

/** Other travelers: the Wanderly feed and people search. */
export function FriendsPage() {
  const [params, setParams] = useSearchParams();
  const view: View = params.get('view') === 'people' ? 'people' : 'feed';
  const trips = useApi<Trip[]>('/trips?limit=100');
  const [posting, setPosting] = useState(false);
  const feed = useFeed();
  const hasTrips = Boolean(trips.data?.length);
  return (
    <Screen eyebrow="Travel together" title="Friends"
      action={view === 'feed' && hasTrips ? <IconButton icon="edit" label="Write a post" onClick={() => setPosting(true)} /> : undefined}>
      <Segmented segments={VIEWS} value={view} onChange={(next) => setParams(next === 'feed' ? {} : { view: next }, { replace: true })} />
      {view === 'feed' ? <Feed feed={feed} hasTrips={hasTrips} onPost={() => setPosting(true)} /> : <People />}
      {posting && trips.data ? <EntryFormSheet post trips={trips.data} onClose={() => setPosting(false)} onSaved={feed.reload} /> : null}
    </Screen>
  );
}

/** "Share a moment…" at the top of the feed: opens the diary entry form as a feed post. */
function PostComposer({ hasTrips, onPost }: { hasTrips: boolean; onPost: () => void }) {
  const navigate = useNavigate();
  return (
    <button type="button" className="card composer" onClick={hasTrips ? onPost : () => navigate('/trips?new=1')}
      aria-label={hasTrips ? 'Write a post for the Wanderly feed' : 'Plan a trip first, then post about it'}>
      <span className="composer-avatar"><UserAvatar /></span>
      <span className="flex stack-xs">
        <span className="small-bold">{hasTrips ? 'Share a moment from your travels' : 'Plan a trip to start posting'}</span>
        <span className="small muted">{hasTrips ? 'A story and photos for every Wanderly traveler' : 'Every post belongs to one of your trips'}</span>
      </span>
      <span className="composer-button"><Icon name={hasTrips ? 'edit' : 'add'} size={16} />{hasTrips ? 'Post' : 'Trip'}</span>
    </button>
  );
}

function Feed({ feed, hasTrips, onPost }: { feed: ReturnType<typeof useFeed>; hasTrips: boolean; onPost: () => void }) {
  const navigate = useNavigate();
  if (feed.loading) return <div className="loading"><Spinner /></div>;
  return (
    <div className="stack">
      <PostComposer hasTrips={hasTrips} onPost={onPost} />
      {feed.posts?.map((post) => <PostCard key={post.id} post={post} />)}
      {feed.posts?.length === 0 && !feed.error ? (
        <EmptyState icon="public" title="Nothing posted yet" description="Be the first: share a moment from your travels, or pick “Wanderly feed” under “Who can see it” on a diary entry.">
          <Button onClick={() => navigate('/trips?view=diary')}>Go to my diary</Button>
        </EmptyState>
      ) : null}
      {feed.error ? <Alert error>{feed.error.message}</Alert> : null}
      {feed.posts?.length && !feed.done ? <Button variant="secondary" loading={feed.loadingMore} onClick={() => void feed.loadMore()}>Show older posts</Button> : null}
    </div>
  );
}

function People() {
  const [query, setQuery] = useState('');
  const text = query.trim();
  const [found, setFound] = useState<{ text: string; people: Person[]; error: string | null } | null>(null);

  // Wait until typing pauses.
  useEffect(() => {
    if (text.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api<Person[]>(`/people?q=${encodeURIComponent(text)}`, { signal: controller.signal })
        .then((people) => setFound({ text, people, error: null }))
        .catch((cause: Error) => { if (cause.name !== 'AbortError') setFound({ text, people: [], error: cause.message }); });
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [text]);

  const current = found?.text === text ? found : null;
  return (
    <div className="stack">
      <label className="search">
        <Icon name="search" size={18} className="muted" />
        <input type="search" aria-label="Search people by name or @username" placeholder="Search people by name or @username" value={query} onChange={(e) => setQuery(e.target.value)} />
        {text.length >= 2 && !current ? <Spinner /> : null}
      </label>
      {text.length < 2 ? <p className="small muted">You can find people once they have posted to the feed.</p> : null}
      {current?.error ? <Alert error>{current.error}</Alert> : null}
      {current && !current.error && !current.people.length ? <p className="small muted">No one who has posted matches “{text}”.</p> : null}
      {current?.people.length ? (
        <div className="card" style={{ gap: 0, paddingBlock: 6 }}>
          {current.people.map((person) => (
            <Link key={person.id} to={`/people/${person.id}`} className="list-row">
              <PersonAvatar name={person.name} url={person.avatar_url} />
              <span className="flex">
                <span className="list-title clamp-1">{person.name}</span>
                <span className="small muted">{person.username && !person.name.startsWith('@') ? `@${person.username} · ` : ''}{person.posts} post{person.posts === 1 ? '' : 's'}</span>
              </span>
              <Icon name="chevron_right" size={20} className="muted" />
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
