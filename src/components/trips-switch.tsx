import { useNavigate } from 'react-router-dom';
import { Segmented } from './ui';

const VIEWS = [
  { value: 'trips', label: 'Trips' },
  { value: 'diary', label: 'Diary' },
] as const;

/** "Trips | Diary" at the top of the Trips section; the diary is the second segment, like in the app. */
export function TripsSwitch({ value }: { value: 'trips' | 'diary' }) {
  const navigate = useNavigate();
  return <Segmented segments={VIEWS} value={value} onChange={(next) => navigate(next === 'diary' ? '/trips?view=diary' : '/trips', { replace: true })} />;
}
