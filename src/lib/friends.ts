import { api } from './api';
import { useApi } from './hooks';
import type { PersonSummary } from './types';

/** GET /api/friends: my friends and the requests to and from me. */
export type FriendsState = {
  friends: (PersonSummary & { since: string | null })[];
  incoming: { id: string; from: PersonSummary; sent_at: string }[];
  outgoing: { id: string; to: PersonSummary; sent_at: string }[];
};
export type Relationship = 'self' | 'friends' | 'request_sent' | 'request_received' | 'none';

export function useFriends() {
  return useApi<FriendsState>('/friends');
}

/** How I relate to someone, from my friends list. */
export function relationTo(state: FriendsState | null, userId: string): { status: Relationship; requestId: string | null } {
  if (!state) return { status: 'none', requestId: null };
  if (state.friends.some((f) => f.id === userId)) return { status: 'friends', requestId: null };
  const sent = state.outgoing.find((r) => r.to.id === userId);
  if (sent) return { status: 'request_sent', requestId: sent.id };
  const got = state.incoming.find((r) => r.from.id === userId);
  if (got) return { status: 'request_received', requestId: got.id };
  return { status: 'none', requestId: null };
}

export const friendActions = {
  request: (userId: string) => api<{ status: Relationship; request_id?: string }>('/friends/requests', { method: 'POST', body: { user_id: userId } }),
  accept: (requestId: string) => api(`/friends/requests/${requestId}/accept`, { method: 'POST' }),
  removeRequest: (requestId: string) => api(`/friends/requests/${requestId}`, { method: 'DELETE' }),
  unfriend: (userId: string) => api(`/friends/${userId}`, { method: 'DELETE' }),
};
