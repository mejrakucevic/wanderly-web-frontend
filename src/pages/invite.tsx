import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { TripCover } from '../components/trip-cover';
import { Alert, Button, DataStatus, EmptyState, Screen } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { formatDate, formatDateRange } from '../lib/format';
import { useApi } from '../lib/hooks';
import type { InvitePreview, Trip } from '../lib/types';

/** /invite/:token — shows which trip you were invited to, then joins it. */
export function InvitePage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const preview = useApi<InvitePreview>(`/invites/${token}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (preview.data?.already_member) return <Navigate to={`/trips/${preview.data.trip.id}`} replace />;
  if (!preview.data) {
    return (
      <Screen title="Trip invite">
        {preview.error ? (
          <EmptyState icon="link_off" title="This invite doesn’t work anymore" description="It may have expired, been used up or revoked. Ask for a new link.">
            <Button variant="secondary" onClick={() => navigate('/trips')}>Go to my trips</Button>
          </EmptyState>
        ) : <DataStatus loading={preview.loading} error={null} />}
      </Screen>
    );
  }

  const { trip, role, expires_at } = preview.data;
  async function join() {
    setBusy(true);
    setError(null);
    try {
      const joined = await api<Trip>(`/invites/${token}/accept`, { method: 'POST' });
      navigate(`/trips/${joined.id}`, { replace: true });
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <Screen eyebrow="You’re invited" title={trip.title} description={`Join this trip to ${role === 'editor' ? 'plan it and split costs together' : 'follow the plan and spending'}.`}>
      <TripCover id={trip.id} destination={trip.destination} height={150} label={formatDateRange(trip.start_date, trip.end_date)} />
      <p className="small muted">You’ll join as <strong>{role === 'editor' ? 'an editor' : 'a viewer'}</strong>. The invite is valid until {formatDate(expires_at)}.</p>
      <Alert error>{error}</Alert>
      <Button icon="group_add" loading={busy} onClick={join}>Join trip</Button>
      <Button variant="secondary" onClick={() => navigate('/trips')}>Not now</Button>
    </Screen>
  );
}
