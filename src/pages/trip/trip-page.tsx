import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { TripFormSheet } from '../../components/trip-form';
import { TripCover } from '../../components/trip-cover';
import { Card } from '../../components/card';
import { Alert, DataStatus, EmptyState, Icon, IconButton, ProgressBar, Screen, Segmented } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { daysBetween, formatDateRange, formatMoney, spentIn, todayISO, tripCountdown, tripPhase } from '../../lib/format';
import { useApi } from '../../lib/hooks';
import type { Activity, DiaryEntry, Expense, Member, Trip } from '../../lib/types';
import { CoverButton } from './cover-button';
import { DiaryTab } from './diary-tab';
import { ExpensesTab } from './expenses-tab';
import { ListsTab } from './lists-tab';
import { PeopleTab } from './people-tab';
import { PlanTab } from './plan-tab';

type Tab = 'plan' | 'expenses' | 'lists' | 'diary' | 'people';
const TABS = [
  { value: 'plan', label: 'Plan' },
  { value: 'expenses', label: 'Spent' },
  { value: 'lists', label: 'Lists' },
  { value: 'diary', label: 'Diary' },
  { value: 'people', label: 'People' },
] as const;

export function TripPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'plan') as Tab;
  const [editing, setEditing] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);

  const trip = useApi<Trip>(`/trips/${id}`);
  const activities = useApi<Activity[]>(`/activities?trip_id=${id}&limit=100`);
  const expenses = useApi<Expense[]>(`/expenses?trip_id=${id}&limit=100`);
  const entries = useApi<DiaryEntry[]>(`/diary-entries?trip_id=${id}&limit=100`);
  const members = useApi<Member[]>(`/trips/${id}/members`);

  if (!trip.data) {
    const missing = trip.error && 'status' in trip.error && trip.error.status === 404;
    return (
      <Screen back="/trips" title={missing ? 'Trip not found' : 'Trip'}>
        {missing
          ? <EmptyState icon="luggage" title="This trip isn’t here anymore" description="It may have been deleted, or you are no longer a member." />
          : <DataStatus loading={trip.loading} error={trip.error} onRetry={trip.reload} />}
      </Screen>
    );
  }

  const t = trip.data;
  const canEdit = t.role !== 'viewer';
  const planned = (activities.data ?? []).reduce((sum, a) => sum + (a.cost ?? 0), 0);
  const spent = spentIn(expenses.data ?? []);
  const days = daysBetween(t.start_date, t.end_date) + 1;

  return (
    <Screen
      back="/trips"
      eyebrow={t.destination}
      title={t.title}
      action={t.role === 'owner' ? <IconButton icon="edit" label="Edit trip" onClick={() => setEditing(true)} /> : <span className="pill">{t.role}</span>}>
      <TripCover id={t.id} destination={t.destination} height={190} label={tripCountdown(t)} coverUrl={t.cover_url} destinationPhoto>
        {t.role === 'owner' ? <CoverButton trip={t} onChanged={trip.setData} onError={setCoverError} /> : null}
      </TripCover>
      <Alert error>{coverError}</Alert>
      {t.start_date <= todayISO() ? (
        <Link to={`/trips/${t.id}/story`} className="card ai-card">
          <span className="circle-icon"><Icon name="movie" size={20} className="gold-text" /></span>
          <span className="flex stack-xs">
            <span className="small-bold">{tripPhase(t) === 'past' ? 'Relive this trip' : 'Your story so far'}</span>
            <span className="small muted">Your route, best moments and a picture to share.</span>
          </span>
          <Icon name="chevron_right" size={20} className="muted" />
        </Link>
      ) : null}

      <div className="facts">
        <Fact icon="calendar_today" label={formatDateRange(t.start_date, t.end_date)} detail={`${days} day${days === 1 ? '' : 's'}`} />
        <Fact icon="account_balance_wallet" label={formatMoney(t.budget, t.currency)} detail="Budget" />
      </div>
      {t.description ? <p className="muted pre-wrap">{t.description}</p> : null}

      <BudgetCard trip={t} planned={planned} spent={spent} />

      <Segmented segments={TABS} value={tab} onChange={(value) => setParams(value === 'plan' ? {} : { tab: value }, { replace: true })} />
      <div key={tab} className="tab-panel fade-in">
      {tab === 'plan' ? <PlanTab trip={t} canEdit={canEdit} state={activities} /> : null}
      {tab === 'expenses' ? <ExpensesTab trip={t} canEdit={canEdit} me={user!.id} state={expenses} members={members.data ?? []} /> : null}
      {tab === 'lists' ? <ListsTab trip={t} me={user!.id} members={members.data ?? []} /> : null}
      {tab === 'diary' ? <DiaryTab trip={t} me={user!.id} state={entries} members={members.data ?? []} /> : null}
      {tab === 'people' ? <PeopleTab trip={t} me={user!.id} state={members} onLeft={() => navigate('/trips')} /> : null}
      </div>

      {editing ? (
        <TripFormSheet trip={t} onClose={() => setEditing(false)}
          onSaved={(saved) => { trip.setData({ ...saved, role: t.role }); expenses.reload(); }}
          onDeleted={() => navigate('/trips', { replace: true })} />
      ) : null}
    </Screen>
  );
}

function Fact({ icon, label, detail }: { icon: string; label: string; detail: string }) {
  return (
    <div className="fact">
      <Icon name={icon} size={20} />
      <span className="small-bold">{label}</span>
      <span className="small muted">{detail}</span>
    </div>
  );
}

function BudgetCard({ trip, planned, spent }: { trip: Trip; planned: number; spent: number }) {
  const total = planned + spent;
  const ratio = trip.budget > 0 ? total / trip.budget : 0;
  const remaining = trip.budget - total;
  return (
    <Card>
      <div className="between">
        <span className="small-bold">
          Planned {formatMoney(planned, trip.currency)}{spent > 0 ? ` · Spent ${formatMoney(spent, trip.currency)}` : ''}
        </span>
        <span className={`small ${remaining < 0 ? 'danger-text' : 'muted'}`}>
          {remaining < 0 ? `${formatMoney(-remaining, trip.currency)} over budget` : `${formatMoney(remaining, trip.currency)} left`}
        </span>
      </div>
      <ProgressBar value={ratio} label={`${Math.round(ratio * 100)} percent of budget used`} />
    </Card>
  );
}
