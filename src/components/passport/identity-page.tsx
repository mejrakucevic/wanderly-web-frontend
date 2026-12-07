import { formatDate } from '../../lib/format';

type Props = { userId: string; email: string; name: string | null; countries: number; cities: number; continents: number; avatar?: React.ReactNode };

/** When the account was made: a MongoDB ObjectId starts with its creation time in seconds. */
export function createdFromId(id: string) {
  const seconds = Number.parseInt(id.slice(0, 8), 16);
  return Number.isFinite(seconds) ? new Date(seconds * 1000).toISOString().slice(0, 10) : null;
}

/** The two "machine-readable" lines at the bottom of the data page (30 characters each). */
export function machineReadable(id: string, name: string, countries: number) {
  const mrzName = name.toUpperCase().replace(/[^A-Z]/g, '<');
  return [
    `P<WND${mrzName}`.padEnd(30, '<').slice(0, 30),
    `${id.slice(0, 9).toUpperCase()}<${String(countries).padStart(3, '0')}<WANDERLY`.padEnd(30, '<').slice(0, 30),
  ];
}

/** The passport's data page: your photo (or initial) in a gold frame, name, email and totals. */
export function IdentityPage({ userId, email, name: profileName, countries, cities, continents, avatar }: Props) {
  const name = profileName || email.split('@')[0] || 'Traveller';
  const since = createdFromId(userId);
  return (
    <section className="identity-page" aria-label="Passport data page">
      <div className="identity-band">
        <span>WANDERLY · PASSPORT</span>
        <span>{userId.slice(0, 8).toUpperCase()}</span>
      </div>
      <div className="identity-row">
        <div className="identity-photo">{avatar ?? <span className="identity-initial">{name[0]?.toUpperCase()}</span>}</div>
        <dl className="identity-fields">
          <Field label="Name" value={name} />
          <Field label="Email" value={email} />
          {since ? <Field label="Traveller since" value={formatDate(since, { month: 'short', year: 'numeric' })} /> : null}
          <div className="identity-counts">
            <Field label="Countries" value={String(countries)} tone="visited" />
            <Field label="Cities" value={String(cities)} tone="text" />
            <Field label="Continents" value={String(continents)} tone="primary" />
          </div>
        </dl>
      </div>
      <div className="identity-mrz" aria-hidden="true">
        {machineReadable(userId, name, countries).map((line) => <div key={line}>{line}</div>)}
      </div>
    </section>
  );
}

function Field({ label, value, tone }: { label: string; value: string; tone?: 'visited' | 'text' | 'primary' }) {
  return (
    <div className={tone ? `identity-count ${tone}` : undefined}>
      <dt>{label}</dt>
      <dd className="clamp-1">{value}</dd>
    </div>
  );
}
