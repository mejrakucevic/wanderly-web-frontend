import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Icon, Spinner } from './components/ui';
import { useAuth } from './lib/auth';
import { DiaryPage } from './pages/diary';
import { EntryPage } from './pages/entry';
import { InvitePage } from './pages/invite';
import { MapPage } from './pages/map';
import { PassportPage } from './pages/passport';
import { ProfilePage } from './pages/profile';
import { PublicTripPage } from './pages/public-trip';
import { SignInPage } from './pages/sign-in';
import { TripPage } from './pages/trip/trip-page';
import { TripsPage } from './pages/trips';

const TABS = [
  { to: '/map', label: 'Map', icon: 'map' },
  { to: '/passport', label: 'Passport', icon: 'book_2' },
  { to: '/trips', label: 'Trips', icon: 'luggage' },
  { to: '/diary', label: 'Diary', icon: 'menu_book' },
  { to: '/profile', label: 'Profile', icon: 'account_circle' },
];

/** Signed-in area: the pages plus the tab bar (bottom on phones, top on desktop). */
function SignedIn() {
  const { user, restoring } = useAuth();
  const location = useLocation();
  if (restoring) return <div className="loading" style={{ minHeight: '100vh', alignItems: 'center' }}><Spinner /></div>;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  return (
    <div className="shell">
      <nav className="tabbar" aria-label="Main">
        <NavLink to="/map" className="brand-link"><Icon name="public" /> WANDERLY</NavLink>
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </nav>
      <Outlet />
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
        <Route path="/trips" element={<TripsPage />} />
        <Route path="/trips/:id" element={<TripPage />} />
        <Route path="/diary" element={<DiaryPage />} />
        <Route path="/diary/:id" element={<EntryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/map" replace />} />
    </Routes>
  );
}
