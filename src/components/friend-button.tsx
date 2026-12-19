import { useState } from 'react';
import { errorMessage } from '../lib/api';
import { friendActions, type Relationship } from '../lib/friends';
import { showToast } from '../lib/toast';
import { Button } from './ui';

/**
 * Add friend / Requested / Accept / Friends, for someone else. `onChange` reloads whatever shows
 * the relationship (the friends list or the profile).
 */
export function FriendButton({ userId, name, status, requestId, onChange, small = true }: {
  userId: string; name: string; status: Relationship; requestId: string | null; onChange: () => void; small?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>, done?: string) {
    setBusy(true);
    try {
      await action();
      if (done) showToast(done);
      onChange();
    } catch (cause) {
      showToast(errorMessage(cause), { error: true });
    } finally {
      setBusy(false);
    }
  }
  if (status === 'self') return null;
  if (status === 'friends') {
    return <Button small={small} variant="secondary" icon="how_to_reg" loading={busy}
      onClick={() => { if (window.confirm(`Remove ${name} from your friends?`)) void run(() => friendActions.unfriend(userId)); }}>Friends</Button>;
  }
  if (status === 'request_sent') {
    return <Button small={small} variant="secondary" icon="schedule" loading={busy}
      onClick={() => { if (window.confirm(`Cancel your friend request to ${name}?`) && requestId) void run(() => friendActions.removeRequest(requestId)); }}>Requested</Button>;
  }
  if (status === 'request_received' && requestId) {
    return (
      <span className="row-sm">
        <Button small={small} icon="check" loading={busy} onClick={() => void run(() => friendActions.accept(requestId), `You and ${name} are friends now.`)}>Accept</Button>
        <Button small={small} variant="secondary" disabled={busy} onClick={() => void run(() => friendActions.removeRequest(requestId))}>Decline</Button>
      </span>
    );
  }
  return <Button small={small} icon="person_add" loading={busy} onClick={() => void run(() => friendActions.request(userId), `Friend request sent to ${name}.`)}>Add friend</Button>;
}
