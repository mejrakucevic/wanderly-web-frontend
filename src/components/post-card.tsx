import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '../lib/format';
import type { FeedPost } from '../lib/types';
import { PersonAvatar } from './person-avatar';
import { PhotoGallery } from './photo-gallery';
import { Icon } from './ui';

const LONG = 420;

/** One post in the feed: who and when, the entry's photos, title, place and text. */
export function PostCard({ post, showAuthor = true }: { post: FeedPost; showAuthor?: boolean }) {
  const [open, setOpen] = useState(false);
  const long = post.content.length > LONG;
  return (
    <article className="card post-card">
      {showAuthor ? (
        <Link to={`/people/${post.author.id}`} className="post-author">
          <PersonAvatar name={post.author.name} url={post.author.avatar_url} />
          <span className="flex">
            <span className="bold clamp-1">{post.author.name}{post.mine ? <span className="muted small"> · you</span> : null}</span>
            <span className="small muted">Posted {formatDate(post.posted_at)}</span>
          </span>
        </Link>
      ) : <span className="small muted">Posted {formatDate(post.posted_at)}</span>}
      {post.photos.length ? <PhotoGallery photos={post.photos} /> : null}
      <div className="stack-sm">
        <h2 className="post-title">{post.title}</h2>
        <div className="row-sm wrap small muted">
          <span className="row-sm" style={{ gap: 4 }}><Icon name="calendar_today" size={14} />{formatDate(post.entry_date)}</span>
          {post.place ? <span className="row-sm" style={{ gap: 4 }}><Icon name="location_on" size={14} />{post.place.name}</span> : null}
        </div>
        {post.content ? (
          <p className={`pre-wrap post-text${long && !open ? ' clamped' : ''}`}>{post.content}</p>
        ) : null}
        {long ? <button type="button" className="link-button small-bold" onClick={() => setOpen((v) => !v)}>{open ? 'Show less' : 'Read more'}</button> : null}
      </div>
    </article>
  );
}
