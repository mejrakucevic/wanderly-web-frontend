import { useParams } from 'react-router-dom';
import { PersonAvatar } from '../components/person-avatar';
import { PostCard } from '../components/post-card';
import { Alert, Button, DataStatus, EmptyState, Screen, Spinner } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useApi } from '../lib/hooks';
import type { Person } from '../lib/types';
import { useFeed } from '../lib/use-feed';

/** Someone's public profile: name, photo, bio and the posts they shared to the feed. */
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
          ? <EmptyState icon="person_remove" title="No public profile" description="This person hasn’t posted anything to the feed, or took their posts down." />
          : <DataStatus loading={person.loading} error={person.error} onRetry={person.reload} />}
      </Screen>
    );
  }
  const p = person.data;
  const me = p.id === user?.id;
  return (
    <Screen back={back} eyebrow={me ? 'Your public profile' : 'Traveler'} title={p.name}>
      <div className="row person-head">
        <PersonAvatar name={p.name} url={p.avatar_url} size={88} />
        <div className="stack-sm flex">
          {p.username && !p.name.startsWith('@') ? <span className="muted">@{p.username}</span> : null}
          <span className="small-bold">{p.posts} post{p.posts === 1 ? '' : 's'} in the feed</span>
          {me ? <span className="small muted">This is what other travelers see. Change your name, photo and bio on your Profile.</span> : null}
        </div>
      </div>
      {p.bio ? <p className="pre-wrap">{p.bio}</p> : null}
      {feed.loading ? <div className="loading"><Spinner /></div> : null}
      {feed.posts?.map((post) => <PostCard key={post.id} post={post} showAuthor={false} />)}
      {feed.posts?.length === 0 && !feed.error ? <p className="small muted">No posts yet.</p> : null}
      {feed.error ? <Alert error>{feed.error.message}</Alert> : null}
      {feed.posts?.length && !feed.done ? <Button variant="secondary" loading={feed.loadingMore} onClick={() => void feed.loadMore()}>Show older posts</Button> : null}
    </Screen>
  );
}
