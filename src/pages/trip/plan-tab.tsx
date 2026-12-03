import { useState } from 'react';
import { ActivityFormSheet } from '../../components/activity-form';
import { Card } from '../../components/card';
import { DataStatus, Icon, IconButton } from '../../components/ui';
import { formatDate, formatMoney } from '../../lib/format';
import type { ApiState } from '../../lib/hooks';
import { itemWhen, PLAN_CATEGORIES, planItemSymbol, type PlanCategory } from '../../lib/plan';
import type { Activity, ActivityCategory, Trip } from '../../lib/types';

type Editing = { category: ActivityCategory; item?: Activity } | null;
const short = (iso: string) => formatDate(iso, { day: 'numeric', month: 'short' });

export function PlanTab({ trip, canEdit, state }: { trip: Trip; canEdit: boolean; state: ApiState<Activity[]> }) {
  const [editing, setEditing] = useState<Editing>(null);
  const activities = state.data ?? [];
  const planned = activities.reduce((sum, a) => sum + (a.cost ?? 0), 0);
  const sorted = [...activities].sort((a, b) =>
    a.activity_date.localeCompare(b.activity_date) || (a.start_time ?? '').localeCompare(b.start_time ?? '') || a.sort_order - b.sort_order);

  return (
    <div className="stack">
      <DataStatus loading={state.loading && !state.data} error={state.error} onRetry={state.reload} />
      {planned > 0 ? <p className="small muted">Planned total: <strong>{formatMoney(planned, trip.currency)}</strong></p> : null}
      {PLAN_CATEGORIES.map((category) => (
        <PlanSection key={category.id} trip={trip} category={category} canEdit={canEdit}
          items={sorted.filter((a) => a.category === category.id)} onOpen={setEditing} />
      ))}
      {editing ? (
        <ActivityFormSheet trip={trip} category={editing.category} item={editing.item} readOnly={!canEdit}
          onClose={() => setEditing(null)} onChanged={state.reload} />
      ) : null}
    </div>
  );
}

function PlanSection({ trip, category, items, canEdit, onOpen }: {
  trip: Trip; category: PlanCategory; items: Activity[]; canEdit: boolean; onOpen: (editing: Editing) => void;
}) {
  const total = items.reduce((sum, a) => sum + (a.cost ?? 0), 0);
  const add = () => onOpen({ category: category.id });
  return (
    <section className="stack-sm">
      <div className="row plan-header">
        <div className="circle-icon sm"><Icon name={category.icon} size={18} /></div>
        <div className="flex">
          <h3>{category.title}</h3>
          {total > 0 ? <span className="small muted">{formatMoney(total, trip.currency)}</span> : null}
        </div>
        {canEdit ? <IconButton icon="add" label={`Add ${category.noun}`} small onClick={add} /> : null}
      </div>
      {items.length > 0 ? (
        <Card style={{ gap: 0, paddingBlock: 8 }}>
          {items.map((item) => (
            <button key={item.id} type="button" className="list-row" onClick={() => onOpen({ category: category.id, item })}>
              <div className="circle-icon"><Icon name={planItemSymbol(item)} size={20} /></div>
              <div className="flex">
                <div className="list-title">{item.title}</div>
                <div className="small primary-text">{itemWhen(item, short)}</div>
                {item.description ? <div className="small muted clamp-2">{item.description}</div> : null}
              </div>
              {item.cost != null ? <span className="small-bold">{formatMoney(item.cost, trip.currency)}</span> : null}
            </button>
          ))}
        </Card>
      ) : canEdit ? (
        <button type="button" className="empty-section" onClick={add}>No {category.title.toLowerCase()} yet · click to add</button>
      ) : (
        <p className="small muted">No {category.title.toLowerCase()} yet.</p>
      )}
    </section>
  );
}
