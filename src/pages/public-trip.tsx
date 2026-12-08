import { Link, useParams } from 'react-router-dom';
import { Card } from '../components/card';
import { PlacesMap, type MapPin } from '../components/map';
import { TripCover } from '../components/trip-cover';
import { DataStatus, EmptyState, Icon, Screen, SectionHeader } from '../components/ui';
import { formatDate, formatDateRange, tripCountdown } from '../lib/format';
import { useApi } from '../lib/hooks';
import { itemWhen, PLAN_CATEGORIES, planItemSymbol } from '../lib/plan';
import type { PublicTrip } from '../lib/types';

const short = (iso: string) => formatDate(iso, { day: 'numeric', month: 'short' });

/** /share/:token — the read-only page a public share link opens. No sign-in. */
export function PublicTripPage() {
  const { token = '' } = useParams();
  const shared = useApi<PublicTrip>(`/public/trips/${token}`);

  return (
    <div className="shell">
      <div className="public-banner">Shared with you on <Link to="/sign-in"><strong>Wanderly</strong></Link> · plan your own trips for free</div>
      {!shared.data ? (
        <Screen title="Shared trip">
          {shared.error
            ? <EmptyState icon="link_off" title="This link doesn’t work anymore" description="The owner may have deleted it, or it has expired." />
            : <DataStatus loading={shared.loading} error={null} />}
        </Screen>
      ) : (
        <SharedTrip data={shared.data} token={token} />
      )}
    </div>
  );
}

function SharedTrip({ data, token }: { data: PublicTrip; token: string }) {
  const { trip, plan, diary } = data;
  const pins: MapPin[] = [
    ...(plan ?? []).flatMap((item, index) => item.place ? [{ id: `plan-${index}`, lat: item.place.lat, lng: item.place.lng, title: item.title, detail: itemWhen(item, short), icon: planItemSymbol(item) }] : []),
    ...(diary ?? []).flatMap((entry, index) => entry.place ? [{ id: `diary-${index}`, lat: entry.place.lat, lng: entry.place.lng, title: entry.title, detail: short(entry.entry_date), icon: 'menu_book' }] : []),
  ];
  return (
    <Screen eyebrow={trip.destination} title={trip.title}>
      <TripCover id={token} destination={trip.destination} height={170} coverUrl={trip.cover_url} label={tripCountdown(trip)} />
      <div className="row-sm small muted"><Icon name="calendar_today" size={16} /> {formatDateRange(trip.start_date, trip.end_date)}</div>
      {trip.description ? <p className="muted pre-wrap">{trip.description}</p> : null}
      {pins.length ? <PlacesMap pins={pins} height={300} /> : null}

      {plan && plan.length > 0 ? (
        <section className="stack">
          <SectionHeader title="The plan" />
          {PLAN_CATEGORIES.map((category) => {
            const items = plan.filter((item) => item.category === category.id);
            if (!items.length) return null;
            return (
              <div key={category.id} className="stack-sm">
                <div className="row plan-header">
                  <div className="circle-icon sm"><Icon name={category.icon} size={18} /></div>
                  <h3>{category.title}</h3>
                </div>
                <Card style={{ gap: 0, paddingBlock: 8 }}>
                  {items.map((item, index) => (
                    <div key={index} className="list-row">
                      <div className="circle-icon"><Icon name={planItemSymbol(item)} size={20} /></div>
                      <div className="flex">
                        <div>{item.title}</div>
                        <div className="small primary-text">{itemWhen(item, short)}</div>
                        {item.place && item.place.name !== item.title ? <div className="small muted">{item.place.name}</div> : null}
                        {item.description ? <div className="small muted pre-wrap">{item.description}</div> : null}
                      </div>
                    </div>
                  ))}
                </Card>
              </div>
            );
          })}
        </section>
      ) : null}

      {diary && diary.length > 0 ? (
        <section className="stack">
          <SectionHeader title="Travel diary" />
          {diary.map((entry, index) => (
            <Card key={index}>
              <span className="small primary-text">{formatDate(entry.entry_date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              <h3 style={{ fontSize: 18 }}>{entry.title}</h3>
              {entry.place ? <span className="small muted row-sm" style={{ gap: 2 }}><Icon name="location_on" size={14} />{entry.place.name}</span> : null}
              <p className="pre-wrap">{entry.content}</p>
            </Card>
          ))}
        </section>
      ) : null}
    </Screen>
  );
}
