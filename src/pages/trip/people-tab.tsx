import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FriendButton } from '../../components/friend-button';
import { relationTo, useFriends } from '../../lib/friends';
import { Card } from '../../components/card';
import { Alert, Button, DataStatus, Icon, IconButton, SectionHeader, Sheet, TextField } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { formatDate, personName } from '../../lib/format';
import { useApi, type ApiState } from '../../lib/hooks';
import type { Invite, Member, ShareLink, Trip } from '../../lib/types';
import { coverFor } from '../../components/trip-cover';

const ROLE_LABEL = { owner: 'Owner', editor: 'Can edit', viewer: 'Can view' } as const;
const inviteUrl = (token: string) => `${window.location.origin}/invite/${token}`;

/**
 * Who is in the trip, with one clear action: invite friends (like the app). The owner clicks a
 * person to change their role or remove them; open invite links and "follow my trip" links sit
 * under "More sharing options".
 */
export function PeopleTab({ trip, me, state, onLeft }: { trip: Trip; me: string; state: ApiState<Member[]>; onLeft: () => void }) {
  const owner = trip.role === 'owner';
  const invites = useApi<Invite[]>(owner ? `/trips/${trip.id}/invites` : null);
  const [inviting, setInviting] = useState(false);
  const [managing, setManaging] = useState<Member | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const members = state.data ?? [];
  const friends = useFriends();
  const alone = members.length <= 1;

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try { await action(); } catch (cause) { setError(errorMessage(cause)); }
  }
  function remove(member: Member) {
    const leaving = member.user_id === me;
    const question = leaving ? `Leave “${trip.title}”? You’ll need a new invite to come back. Your diary entries stay yours.` : `Remove ${personName(member.email)}? They will no longer see this trip.`;
    if (!window.confirm(question)) return;
    setManaging(null);
    void run(async () => {
      await api(`/trips/${trip.id}/members/${member.user_id}`, { method: 'DELETE' });
      if (leaving) onLeft(); else state.reload();
    });
  }
  const open = (invites.data ?? []).filter((invite) => invite.max_uses === null || invite.uses < invite.max_uses);

  return (
    <div className="stack">
      {owner ? (
        <Card style={{ alignItems: 'center', textAlign: 'center', padding: 24, gap: 8 }} className="fade-in-up">
          <span className="circle-icon big"><Icon name="group" size={26} /></span>
          <strong style={{ fontSize: 18 }}>{alone ? 'Travelling with friends?' : 'Invite more friends'}</strong>
          <span className="small muted">Plan together, split costs and keep a diary of the trip.</span>
          <Button icon="person_add" onClick={() => setInviting(true)}>Invite friends</Button>
        </Card>
      ) : null}
      <DataStatus loading={state.loading && !state.data} error={state.error} onRetry={state.reload} />
      {members.length ? (
        <Card style={{ gap: 0, paddingBlock: 8 }}>
          {members.map((member, index) => {
            const cover = coverFor(member.user_id);
            const canManage = owner && member.role !== 'owner';
            const name = member.user_id === me ? 'You' : personName(member.email);
            const relation = relationTo(friends.data, member.user_id);
            const content = (
              <>
                <span className="avatar" style={{ background: cover.background, color: cover.text }}>{(member.email ?? '?')[0]}</span>
                <span className="flex stack-xs">
                  <span className="bold clamp-1">{name}</span>
                  <span className="small muted clamp-1">{ROLE_LABEL[member.role]}{relation.status === 'friends' ? ' · Friend' : ''}</span>
                </span>
              </>
            );
            return (
              <div key={member.user_id} className="person-row fade-in-up" style={{ animationDelay: `${index * 50}ms` }}>
                {member.user_id === me || !member.email
                  ? <span className="person-link">{content}</span>
                  : <Link to={`/people/${member.user_id}`} className="person-link" title={`Open ${name}’s profile`}>{content}</Link>}
                {member.user_id !== me && member.email && friends.data ? (
                  <FriendButton userId={member.user_id} name={name} status={relation.status} requestId={relation.requestId} onChange={friends.reload} />
                ) : null}
                {canManage ? <IconButton icon="more_horiz" label={`${name}: change role or remove`} small onClick={() => setManaging(member)} /> : null}
              </div>
            );
          })}
        </Card>
      ) : null}
      <Alert error>{error}</Alert>
      {owner ? (
        <>
          <button type="button" className="text-btn disclosure" aria-expanded={more} onClick={() => setMore((v) => !v)}>
            More sharing options <Icon name={more ? 'expand_less' : 'expand_more'} size={18} />
          </button>
          {more ? (
            <div className="stack fade-in">
              <OpenInvites invites={open} onRevoke={(invite) => void run(async () => { await api(`/trips/${trip.id}/invites/${invite.id}`, { method: 'DELETE' }); invites.reload(); })} />
              <ShareLinks trip={trip} />
            </div>
          ) : null}
        </>
      ) : (
        <button type="button" className="text-btn disclosure danger-text" onClick={() => remove({ user_id: me, email: null, role: trip.role, joined_at: '' })}>Leave this trip</button>
      )}
      {inviting ? <InviteSheet trip={trip} onClose={() => setInviting(false)} onCreated={invites.reload} /> : null}
      {managing ? (
        <Sheet title={personName(managing.email)} onClose={() => setManaging(null)}>
          <p className="small muted">{ROLE_LABEL[managing.role]} · {managing.email ?? 'Account deleted'}</p>
          <Button variant="secondary" icon={managing.role === 'editor' ? 'visibility' : 'edit'} onClick={() => {
            const member = managing;
            setManaging(null);
            void run(async () => { await api(`/trips/${trip.id}/members/${member.user_id}`, { method: 'PATCH', body: { role: member.role === 'editor' ? 'viewer' : 'editor' } }); state.reload(); });
          }}>{managing.role === 'editor' ? 'Make view only' : 'Let them edit the plan'}</Button>
          <Button variant="danger" icon="person_remove" onClick={() => remove(managing)}>Remove from trip</Button>
        </Sheet>
      ) : null}
    </div>
  );
}

/** "Invite friends": a group link (7 days) for any chat, shared with the Web Share API or copied. */
function InviteSheet({ trip, onClose, onCreated }: { trip: Trip; onClose: () => void; onCreated: () => void }) {
  const [busy, setBusy] = useState<'editor' | 'viewer' | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function make(role: 'editor' | 'viewer') {
    setBusy(role);
    setError(null);
    try {
      const created = await api<Invite>(`/trips/${trip.id}/invites`, { method: 'POST', body: { role, expires_in_days: 7, max_uses: null } });
      onCreated();
      if (!created.token) return;
      const url = inviteUrl(created.token);
      setLink(url);
      const text = `Join my trip “${trip.title}” on Wanderly: ${url}`;
      if (typeof navigator.share === 'function') await navigator.share({ title: trip.title, text }).catch(() => undefined);
      else await navigator.clipboard?.writeText(url).catch(() => undefined);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Sheet title="Invite friends" onClose={onClose}>
      <p className="small muted">Send a link in any chat. Everyone who opens it in the next 7 days can join.</p>
      {link ? <CopyField label="Your invite link (shown only once)" url={link} /> : (
        <div className="stack-sm">
          <Button icon="edit_note" loading={busy === 'editor'} disabled={busy !== null} onClick={() => void make('editor')}>They can plan with me</Button>
          <Button variant="secondary" icon="visibility" loading={busy === 'viewer'} disabled={busy !== null} onClick={() => void make('viewer')}>They can only look</Button>
        </div>
      )}
      <Alert error>{error}</Alert>
    </Sheet>
  );
}

/** Invite links that still work, to revoke one that went to the wrong chat. */
function OpenInvites({ invites, onRevoke }: { invites: Invite[]; onRevoke: (invite: Invite) => void }) {
  return (
    <section className="stack-sm">
      <SectionHeader title="Open invite links" />
      <Card style={{ gap: 0, paddingBlock: 8 }}>
        {invites.length === 0 ? <p className="small muted" style={{ padding: '8px 0' }}>None right now. “Invite friends” makes one.</p> : null}
        {invites.map((invite) => (
          <div key={invite.id} className="list-row">
            <span className="circle-icon"><Icon name="link" size={20} /></span>
            <span className="flex stack-xs">
              <span className="bold">{ROLE_LABEL[invite.role]}</span>
              <span className="small muted">{invite.max_uses === null ? `${invite.uses} joined` : `${invite.uses} of ${invite.max_uses} used`} · until {formatDate(invite.expires_at, { day: 'numeric', month: 'short' })}</span>
            </span>
            <IconButton icon="link_off" label="Revoke invite link" variant="danger" small onClick={() => onRevoke(invite)} />
          </div>
        ))}
      </Card>
    </section>
  );
}

function CopyField({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="stack-sm">
      <span className="small-bold">{label}</span>
      <div className="code">{url}</div>
      <Button small variant="secondary" icon={copied ? 'check' : 'content_copy'}
        onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true))}>
        {copied ? 'Copied' : 'Copy link'}
      </Button>
    </div>
  );
}

function ShareLinks({ trip }: { trip: Trip }) {
  const links = useApi<ShareLink[]>(`/trips/${trip.id}/share-links`);
  const [label, setLabel] = useState('');
  const [showPlan, setShowPlan] = useState(true);
  const [showDiary, setShowDiary] = useState(false);
  const [created, setCreated] = useState<ShareLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      setCreated(await api<ShareLink>(`/trips/${trip.id}/share-links`, { method: 'POST', body: { label: label.trim() || null, show_plan: showPlan, show_diary: showDiary } }));
      setLabel('');
      links.reload();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function remove(link: ShareLink) {
    if (!window.confirm('Delete this link? People who have it will no longer see the trip.')) return;
    try {
      await api(`/trips/${trip.id}/share-links/${link.id}`, { method: 'DELETE' });
      if (created?.id === link.id) setCreated(null);
      links.reload();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <section className="stack">
      <SectionHeader title="Public links" detail="A read-only page for family and friends, no account needed. Costs are never shown." />
      <Card>
        <TextField label="Name (only you see it)" placeholder="Family, Instagram…" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={100} />
        <label className="check"><input type="checkbox" checked={showPlan} onChange={(e) => setShowPlan(e.target.checked)} /> Show the plan</label>
        <label className="check"><input type="checkbox" checked={showDiary} onChange={(e) => setShowDiary(e.target.checked)} /> Show diary entries marked “Public”</label>
        <Button icon="share" loading={busy} onClick={create}>Create public link</Button>
        {created?.token ? <CopyField label="Your public link. It is shown only once." url={`${window.location.origin}/share/${created.token}`} /> : null}
        <Alert error>{error}</Alert>
      </Card>
      <DataStatus loading={links.loading && !links.data} error={links.error} onRetry={links.reload} />
      {links.data?.length ? (
        <Card style={{ gap: 0, paddingBlock: 8 }}>
          {links.data.map((link) => (
            <div key={link.id} className="list-row">
              <div className="circle-icon"><Icon name="public" size={20} /></div>
              <div className="flex">
                <div className="bold clamp-1">{link.label || 'Public link'}</div>
                <div className="small muted">
                  {[link.show_plan && 'plan', link.show_diary && 'diary'].filter(Boolean).join(' + ') || 'trip only'}
                  {' · '}{link.view_count} view{link.view_count === 1 ? '' : 's'}
                  {link.expires_at ? ` · until ${formatDate(link.expires_at)}` : ''}
                </div>
              </div>
              <IconButton icon="delete" label="Delete link" variant="danger" small onClick={() => void remove(link)} />
            </div>
          ))}
        </Card>
      ) : null}
    </section>
  );
}
