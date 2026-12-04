import { useState } from 'react';
import { Card } from '../../components/card';
import { Alert, Button, ChipGroup, DataStatus, Icon, IconButton, SectionHeader, TextField } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { formatDate, personName } from '../../lib/format';
import { useApi, type ApiState } from '../../lib/hooks';
import type { Invite, Member, ShareLink, Trip } from '../../lib/types';
import { coverFor } from '../../components/trip-cover';

const ROLES = [
  { value: 'editor', label: 'Can edit' },
  { value: 'viewer', label: 'Can view' },
] as const;
const ROLE_LABEL = { owner: 'Owner', editor: 'Can edit', viewer: 'Can view' } as const;

export function PeopleTab({ trip, me, state, onLeft }: { trip: Trip; me: string; state: ApiState<Member[]>; onLeft: () => void }) {
  const owner = trip.role === 'owner';
  return (
    <div className="stack">
      <Members trip={trip} me={me} state={state} onLeft={onLeft} />
      {owner ? <Invites trip={trip} /> : null}
      {owner ? <ShareLinks trip={trip} /> : null}
    </div>
  );
}

function Members({ trip, me, state, onLeft }: { trip: Trip; me: string; state: ApiState<Member[]>; onLeft: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const owner = trip.role === 'owner';

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try { await action(); } catch (cause) { setError(errorMessage(cause)); }
  }
  const changeRole = (member: Member, role: string) =>
    run(async () => { await api(`/trips/${trip.id}/members/${member.user_id}`, { method: 'PATCH', body: { role } }); state.reload(); });
  const remove = (member: Member) => {
    const leaving = member.user_id === me;
    if (!window.confirm(leaving ? `Leave “${trip.title}”? You’ll need a new invite to come back.` : `Remove ${personName(member.email)} from this trip?`)) return;
    void run(async () => {
      await api(`/trips/${trip.id}/members/${member.user_id}`, { method: 'DELETE' });
      if (leaving) onLeft(); else state.reload();
    });
  };

  return (
    <section className="stack">
      <SectionHeader title="Travellers" detail={owner ? 'Invite friends to plan and split costs together.' : undefined} />
      <DataStatus loading={state.loading && !state.data} error={state.error} onRetry={state.reload} />
      {state.data ? (
        <Card style={{ gap: 0, paddingBlock: 8 }}>
          {state.data.map((member) => {
            const cover = coverFor(member.user_id);
            return (
              <div key={member.user_id} className="list-row">
                <div className="avatar" style={{ background: cover.background, color: cover.text }}>{(member.email ?? '?')[0]}</div>
                <div className="flex">
                  <div className="bold clamp-1">{member.user_id === me ? 'You' : personName(member.email)}</div>
                  <div className="small muted clamp-1">{member.email ?? 'Account deleted'}</div>
                </div>
                {owner && member.role !== 'owner' ? (
                  <>
                    <select className="input" style={{ width: 'auto', minHeight: 40, padding: '6px 36px 6px 12px', fontSize: 14 }} aria-label={`Role of ${personName(member.email)}`}
                      value={member.role} onChange={(e) => void changeRole(member, e.target.value)}>
                      {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                    <IconButton icon="person_remove" label={`Remove ${personName(member.email)}`} variant="danger" small onClick={() => remove(member)} />
                  </>
                ) : (
                  <span className="pill">{ROLE_LABEL[member.role]}</span>
                )}
              </div>
            );
          })}
        </Card>
      ) : null}
      <Alert error>{error}</Alert>
      {!owner ? <Button variant="danger" icon="logout" onClick={() => remove({ user_id: me, email: null, role: trip.role, joined_at: '' })}>Leave trip</Button> : null}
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

function Invites({ trip }: { trip: Trip }) {
  const invites = useApi<Invite[]>(`/trips/${trip.id}/invites`);
  const [role, setRole] = useState<'editor' | 'viewer'>('editor');
  const [singleUse, setSingleUse] = useState(true);
  const [created, setCreated] = useState<Invite | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      setCreated(await api<Invite>(`/trips/${trip.id}/invites`, { method: 'POST', body: { role, expires_in_days: 7, max_uses: singleUse ? 1 : null } }));
      invites.reload();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(invite: Invite) {
    try {
      await api(`/trips/${trip.id}/invites/${invite.id}`, { method: 'DELETE' });
      if (created?.id === invite.id) setCreated(null);
      invites.reload();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  const open = (invites.data ?? []).filter((invite) => invite.max_uses === null || invite.uses < invite.max_uses);
  return (
    <section className="stack">
      <SectionHeader title="Invite links" detail="Anyone with the link can join after signing in. Links expire after 7 days." />
      <Card>
        <ChipGroup label="Role for new members" options={ROLES} value={role} onChange={setRole} />
        <label className="check small">
          <input type="checkbox" checked={singleUse} onChange={(e) => setSingleUse(e.target.checked)} />
          One person only (turn off for a group chat link)
        </label>
        <Button icon="person_add" loading={busy} onClick={create}>Create invite link</Button>
        {created?.token ? <CopyField label="Send this link. It is shown only once." url={`${window.location.origin}/invite/${created.token}`} /> : null}
        <Alert error>{error}</Alert>
      </Card>
      {open.length > 0 ? (
        <Card style={{ gap: 0, paddingBlock: 8 }}>
          {open.map((invite) => (
            <div key={invite.id} className="list-row">
              <div className="circle-icon"><Icon name="link" size={20} /></div>
              <div className="flex">
                <div className="bold">{ROLE_LABEL[invite.role]}</div>
                <div className="small muted">
                  {invite.max_uses === null ? `${invite.uses} joined` : `${invite.uses} of ${invite.max_uses} used`} · expires {formatDate(invite.expires_at)}
                </div>
              </div>
              <IconButton icon="link_off" label="Revoke invite" variant="danger" small onClick={() => void revoke(invite)} />
            </div>
          ))}
        </Card>
      ) : null}
    </section>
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
