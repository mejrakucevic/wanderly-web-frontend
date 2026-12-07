import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, Screen } from '../components/ui';

/** Explore destinations: countries, featured places and holidays (filled in by the Explore feature). */
export function ExplorePage() {
  const navigate = useNavigate();
  return (
    <Screen eyebrow="Discover" title="Explore">
      <EmptyState icon="explore" title="Explore is on its way" description="Facts, weather and public holidays for every country, and featured destinations to inspire your next trip.">
        <Button variant="secondary" onClick={() => navigate('/map')}>Open the map</Button>
      </EmptyState>
    </Screen>
  );
}
