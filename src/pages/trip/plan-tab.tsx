import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActivityFormSheet } from '../../components/activity-form';
import { Card } from '../../components/card';
import { PlacesMap, type MapPin } from '../../components/map';
import { DataStatus, Icon, IconButton } from '../../components/ui';
import { formatDate, formatMoney } from '../../lib/format';
import type { ApiState } from '../../lib/hooks';
import { itemWhen, PLAN_CATEGORIES, planItemSymbol, type PlanCategory } from '../../lib/plan';
import type { Activity, ActivityCategory, Trip } from '../../lib/types';

type Editing = { category: ActivityCategory; item?: Activity } | null;
const short = (iso: string) => formatDate(iso, { day: 'numeric', month: 'short' });

/** The middle of all pins: new place searches rank results near the rest of the trip first. */
export function centerOf(points: { lat: number; lng: number }[]) {
  if (!points.length) return null;
  return { lat: points.reduce((sum, p) => sum + p.lat, 0) / points.length, lng: points.reduce((sum, p) => sum + p.lng, 0) / points.length };
}

export function PlanTab({ trip, canEdit, state }: { trip: Trip; canEdit: boolean; state: ApiState<Activity[]> }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const activities = state.data ?? [];
  const planned = activities.reduce((sum, a) => sum + (a.cost ?? 0), 0);
  const sorted = [...activities].sort((a, b) =>
    a.activity_date.localeCompare(b.activity_date) || (a.start_time ?? '').localeCompare(b.start_time ?? '') || a.sort_order - b.sort_order);
  const pins: MapPin[] = sorted.flatMap((item) => item.place ? [{
    id: item.id, lat: item.place.lat, lng: item.place.lng, title: item.title, icon: planItemSymbol(item),
    detail: [itemWhen(item, short), item.place.name !== item.title ? item.place.name : null].filter(Boolean).join(' · '),
  }] : []);

  return (
    <div className="stack">
      <DataStatus loading={state.loading && !state.data} error={state.error} onRetry={state.reload} />
      {pins.length > 0 ? (
        <section className="stack-sm">
          <PlacesMap pins={pins} height={340} selectedId={selected} onSelect={setSelected} />
          <p className="small muted">{pins.length} of {activities.length} plan items on the map{pins.length < activities.length && canEdit ? ' · add a place to an item to pin it' : ''}.</p>
        </section>
      ) : activities.length > 0 && canEdit ? (
        <Card boxed className="dashed" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Icon name="location_on" className="primary-text" />
          <span className="small muted">Add a place to your plan items to see them on a map.</span>
        </Card>
      ) : null}
      {planned > 0 ? <p className="small muted">Planned total: <strong>{formatMoney(planned, trip.currency)}</strong></p> : null}
      {PLAN_CATEGORIES.map((category) => (
        <PlanSection key={category.id} trip={trip} category={category} canEdit={canEdit} selected={selected}
          items={sorted.filter((a) => a.category === category.id)} onOpen={setEditing} />
      ))}
      <Link to={`/trips/${trip.id}/ai${canEdit ? '' : '?mode=ask'}`} className="link-row fade-in-up">
        <Icon name="auto_awesome" size={24} className="primary-text" />
        <span className="flex stack-xs">
          <span className="small-bold">{canEdit ? 'Plan with AI' : 'Ask the AI'}</span>
          <span className="small muted">{canEdit
            ? 'Get ideas for every day of the trip and add the ones you like, or ask anything about your trip.'
            : 'Ask what is planned, what to pack or what to see.'}</span>
        </span>
        <Icon name="chevron_right" size={20} className="muted" />
      </Link>
      {editing ? (
        <ActivityFormSheet trip={trip} category={editing.category} item={editing.item} readOnly={!canEdit} near={centerOf(pins)}
          onClose={() => setEditing(null)} onChanged={state.reload} />
      ) : null}
    </div>
  );
}

function PlanSection({ trip, category, items, canEdit, selected, onOpen }: {
  trip: Trip; category: PlanCategory; items: Activity[]; canEdit: boolean; selected: string | null; onOpen: (editing: Editing) => void;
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
        <div className="plan-list">
          {items.map((item, index) => (
            <button key={item.id} type="button" className={`list-row plan-row fade-in-up${item.id === selected ? ' selected' : ''}`}
              style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }} onClick={() => onOpen({ category: category.id, item })}>
              <div className="circle-icon"><Icon name={planItemSymbol(item)} size={20} /></div>
              <div className="flex">
                <div className="list-title">{item.title}</div>
                <div className="small primary-text">{itemWhen(item, short)}</div>
                {item.place ? (
                  <div className="small muted place-line clamp-1">
                    <Icon name="location_on" size={14} />
                    <span className="clamp-1">{item.place.name !== item.title ? item.place.name : item.place.address ?? item.place.name}</span>
                  </div>
                ) : null}
                {item.description ? <div className="small muted clamp-2">{item.description}</div> : null}
              </div>
              {item.cost != null ? <span className="small-bold">{formatMoney(item.cost, trip.currency)}</span> : null}
            </button>
          ))}
        </div>
      ) : canEdit ? (
        <button type="button" className="empty-section" onClick={add}><Icon name="add" size={16} /> Add {category.noun}</button>
      ) : (
        <p className="small muted">No {category.title.toLowerCase()} yet.</p>
      )}
    </section>
  );
}
