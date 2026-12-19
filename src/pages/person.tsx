import { Link, useParams } from 'react-router-dom';
import { FriendButton } from '../components/friend-button';
import { PersonAvatar } from '../components/person-avatar';
import { PostCard } from '../components/post-card';
import { Alert, Button, DataStatus, EmptyState, Icon, Screen, Spinner } from '../components/ui';
import { countryFlag, countryName } from '../lib/countries';
import { useAuth } from '../lib/auth';
import { useApi } from '../lib/hooks';
import type { Person } from '../lib/types';
import { useFeed } from '../lib/use-feed';

/**
 * Someone's profile: photo, name, friend button, and (unless it is private and we aren't friends)
 * bio, stats, visited countries and the posts they shared to the feed.
 */
export function PersonPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const person = useApi<Person>(`/people/${id}`);
  const feed = useFeed(id);
  const back = '/friends';

  if (!person.data) {
    const missing = person.error && 'status' in person.error && (person.error.status === 404 || person.error.status === 400);
    return (
      <Screen back={back} title={missing ? 'Not found' : 'Traveler'}>
        {missing
          ? <EmptyState icon="person_remove" title="Profile not available" description="You can open the profiles of people you share a trip with, your friends, and people who posted to the feed." />
          : <DataStatus loading={person.loading} error={person.error} onRetry={person.reload} />}
      </Screen>
    );
  }
  const p = person.data;
  const me = p.id === user?.id;
  const reload = () => { person.reload(); feed.reload(); };
  return (
    <Screen back={back} eyebrow={me ? 'Your profile, as others see it' : 'Traveler'} title={p.name}>
      <div className="person-hero fade-in-up">
        <PersonAvatar name={p.name} url={p.avatar_url} size={96} />
        <div className="stack-sm flex">
          {p.username && !p.name.startsWith('@') ? <span className="muted">@{p.username}</span> : null}
          {p.private ? <span className="small muted row-sm" style={{ gap: 4 }}><Icon name="lock" size={14} /> Private profile</span> : null}
          {!me ? <div><FriendButton userId={p.id} name={p.name} status={p.relationship} requestId={p.request_id} onChange={reload} small={false} /></div> : null}
          {me ? <span className="small muted">Change your name, photo, bio and privacy on your <Link to="/profile">Profile</Link>.</span> : null}
        </div>
      </div>

      {p.limited ? (
        <div className="locked fade-in-up">
          <Icon name="lock" size={28} />
          <strong>This profile is private</strong>
          <span className="small muted">{p.relationship === 'request_sent' ? `When ${p.name} accepts your request, you’ll see their trips, passport and posts.` : `Add ${p.name} as a friend to see their trips, passport and posts.`}</span>
        </div>
      ) : (
        <>
          {p.bio ? <p className="pre-wrap person-bio">{p.bio}</p> : null}
          <div className="person-stats fade-in-up">
            <div><strong>{p.countries?.length ?? 0}</strong><span className="small muted">{p.countries?.length === 1 ? 'country' : 'countries'}</span></div>
            <div><strong>{p.trips_completed ?? 0}</strong><span className="small muted">{p.trips_completed === 1 ? 'trip' : 'trips'}</span></div>
            <div><strong>{p.posts ?? 0}</strong><span className="small muted">{p.posts === 1 ? 'post' : 'posts'}</span></div>
          </div>
          {p.countries?.length ? (
            <div className="flag-row" aria-label="Countries visited">
              {p.countries.map((code) => <span key={code} className="flag" title={countryName(code)}>{countryFlag(code)}</span>)}
            </div>
          ) : null}
          {feed.loading ? <div className="loading"><Spinner /></div> : null}
          {feed.posts?.map((post) => <PostCard key={post.id} post={post} showAuthor={false} />)}
          {feed.posts?.length === 0 && !feed.error ? <p className="small muted">No posts yet.</p> : null}
          {feed.error ? <Alert error>{feed.error.message}</Alert> : null}
          {feed.posts?.length && !feed.done ? <Button variant="secondary" loading={feed.loadingMore} onClick={() => void feed.loadMore()}>Show older posts</Button> : null}
        </>
      )}
    </Screen>
  );
}
