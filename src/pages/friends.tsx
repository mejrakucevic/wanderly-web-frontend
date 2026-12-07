import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, Screen } from '../components/ui';

/** People you share trips with (filled in by the Friends feature). */
export function FriendsPage() {
  const navigate = useNavigate();
  return (
    <Screen eyebrow="Travel together" title="Friends">
      <EmptyState icon="group" title="Travel with friends" description="Everyone you share a trip with will appear here. Invite friends from a trip’s People tab.">
        <Button onClick={() => navigate('/trips')}>Go to my trips</Button>
      </EmptyState>
    </Screen>
  );
}
