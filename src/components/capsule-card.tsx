import { Link } from 'react-router-dom';
import { capsuleSummary, type Capsule } from '../lib/capsules';
import { useApi } from '../lib/hooks';
import { Icon } from './ui';

/** On the trip's Diary tab: opens the time capsules, and says when one is ready. */
export function CapsuleCard({ tripId }: { tripId: string }) {
  const capsules = useApi<Capsule[]>(`/trips/${tripId}/capsules`);
  const { open, text } = capsuleSummary(capsules.data ?? []);
  return (
    <Link to={`/trips/${tripId}/capsules`} className="card ai-card">
      <span className="circle-icon"><Icon name={open > 0 ? 'auto_awesome' : 'lock'} size={20} className={open > 0 ? 'gold-text' : undefined} /></span>
      <span className="flex stack-xs">
        <span className="small-bold">Time capsules</span>
        <span className={`small ${open > 0 ? 'gold-text' : 'muted'}`}>{text}</span>
      </span>
      <Icon name="chevron_right" size={20} className="muted" />
    </Link>
  );
}
