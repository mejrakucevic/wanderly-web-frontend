import { Navigate, Outlet, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { MainNav } from './components/main-nav';
import { Toaster } from './components/toaster';
import { Spinner } from './components/ui';
import { ProfileAvatar } from './components/user-avatar';
import { useAuth } from './lib/auth';
import { DiaryPage } from './pages/diary';
import { EntryPage } from './pages/entry';
import { ExplorePage } from './pages/explore';
import { ExploreCountryPage } from './pages/explore-country';
import { ExplorePlacePage } from './pages/explore-place';
import { FriendsPage } from './pages/friends';
import { PersonPage } from './pages/person';
import { TripAiPage } from './pages/trip-ai';
import { CapsulesPage } from './pages/capsules';
import { StoryPage } from './pages/story';
import { InvitePage } from './pages/invite';
import { MapPage } from './pages/map';
import { PassportPage } from './pages/passport';
import { ProfilePage } from './pages/profile';
import { PublicTripPage } from './pages/public-trip';
import { SignInPage } from './pages/sign-in';
import { TripPage } from './pages/trip/trip-page';
import { TripsPage } from './pages/trips';

/** /trips shows the trips, or the diary with ?view=diary ("Trips | Diary"). */
function TripsSection() {
  const [params] = useSearchParams();
  return params.get('view') === 'diary' ? <DiaryPage /> : <TripsPage />;
}

/** Signed-in area: a top bar with your avatar, the pages, and the main navigation. */
function SignedIn() {
  const { user, restoring } = useAuth();
  const location = useLocation();
  if (restoring) return <div className="loading" style={{ minHeight: '100vh', alignItems: 'center' }}><Spinner /></div>;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  return (
    <div className="shell">
      <header className="topbar">
        <ProfileAvatar />
        <span className="brand">WANDERLY</span>
        <MainNav />
      </header>
      <Outlet />
      <Toaster />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/share/:token" element={<PublicTripPage />} />
      <Route element={<SignedIn />}>
        <Route path="/map" element={<MapPage />} />
        <Route path="/passport" element={<PassportPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/explore/countries/:code" element={<ExploreCountryPage />} />
        <Route path="/explore/places/:title" element={<ExplorePlacePage />} />
        <Route path="/trips" element={<TripsSection />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="/people/:id" element={<PersonPage />} />
        <Route path="/trips/:id" element={<TripPage />} />
        <Route path="/trips/:id/ai" element={<TripAiPage />} />
        <Route path="/trips/:id/capsules" element={<CapsulesPage />} />
        <Route path="/trips/:id/story" element={<StoryPage />} />
        <Route path="/diary" element={<Navigate to="/trips?view=diary" replace />} />
        <Route path="/diary/:id" element={<EntryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/map" replace />} />
    </Routes>
  );
}
