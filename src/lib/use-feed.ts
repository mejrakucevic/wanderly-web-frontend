import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { FeedPost } from './types';

const PAGE = 20;

/** Feed posts, newest first, a page at a time (`author`: one person's posts). */
export function useFeed(author?: string) {
  const key = author ?? '';
  const [state, setState] = useState<{ key: string; posts: FeedPost[]; done: boolean; error: Error | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  const fetchPage = useCallback((before?: string) => {
    const params = new URLSearchParams({ limit: String(PAGE) });
    if (before) params.set('before', before);
    if (author) params.set('author', author);
    return api<FeedPost[]>(`/feed?${params}`);
  }, [author]);

  useEffect(() => {
    let active = true;
    fetchPage().then(
      (posts) => { if (active) setState({ key, posts, done: posts.length < PAGE, error: null }); },
      (error: Error) => { if (active) setState({ key, posts: [], done: true, error }); },
    );
    return () => { active = false; };
  }, [fetchPage, key, version]);

  const current = state?.key === key ? state : null;

  async function loadMore() {
    if (!current || current.done || busy) return;
    setBusy(true);
    try {
      const older = await fetchPage(current.posts[current.posts.length - 1]?.posted_at);
      setState({ ...current, posts: [...current.posts, ...older], done: older.length < PAGE });
    } catch (error) {
      setState({ ...current, error: error as Error });
    } finally {
      setBusy(false);
    }
  }

  return { reload: () => setVersion((v) => v + 1), posts: current?.posts ?? null, done: current?.done ?? false, error: current?.error ?? null, loading: !current, loadingMore: busy, loadMore };
}
