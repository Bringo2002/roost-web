import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AppLayout } from './components/Layout/AppLayout';
import { HomePage } from './pages/Home/HomePage';
import { SearchPage } from './pages/Search/SearchPage';
import { PropertyDetailPage } from './pages/PropertyDetail/PropertyDetailPage';
import { LoginPage } from './pages/Login/LoginPage';
import { SavedPage } from './pages/Saved/SavedPage';
import { MessagesPage } from './pages/Messages/MessagesPage';
import { ProfilePage } from './pages/Profile/ProfilePage';
import { HostingPage } from './pages/Hosting/HostingPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { FeedPage } from './pages/Feed/FeedPage';
import { PlaceholderPage } from './pages/Placeholder/PlaceholderPage';
import { InspectionWizardPage } from './pages/Inspections/InspectionWizardPage';
import { PhoneVerificationPage } from './pages/PhoneVerification/PhoneVerificationPage';
import { ListingIntroPage } from './pages/ListProperty/ListingIntroPage';
import { ListPropertyPage } from './pages/ListProperty/ListPropertyPage';
import { ApplyPage } from './pages/Apply/ApplyPage';
import { MyApplicationsPage } from './pages/Applications/MyApplicationsPage';
import { MyInspectionsPage } from './pages/Inspections/MyInspectionsPage';
import { PrivacyPolicyPage } from './pages/Legal/PrivacyPolicyPage';
import { DeleteAccountPage } from './pages/Legal/DeleteAccountPage';
import { VerificationCenterPage } from './pages/Verification/VerificationCenterPage';
import { WelcomePage } from './pages/Welcome/WelcomePage';
import { FirstVisit } from './pages/Welcome/FirstVisit';
import { AboutPage } from './pages/About/AboutPage';
import { BlockedUsersPage } from './pages/Blocked/BlockedUsersPage';
import { HostProfilePage } from './pages/Host/HostProfilePage';
import { EndorsementPage } from './pages/Endorsement/EndorsementPage';

// Leaflet is heavy and only this screen needs it.
const MapPage = lazy(() =>
  import('./pages/Map/MapPage').then(m => ({ default: m.MapPage })),
);
const PropertyMapPage = lazy(() =>
  import('./pages/PropertyMap/PropertyMapPage').then(m => ({ default: m.PropertyMapPage })),
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="welcome" element={<WelcomePage />} />
          <Route element={<AppLayout />}>
            <Route index element={<FirstVisit><HomePage /></FirstVisit>} />
            <Route path="search" element={<SearchPage />} />
            <Route path="property/:id" element={<PropertyDetailPage />} />
            <Route path="property/:id/apply" element={<ApplyPage />} />
            <Route path="applications" element={<MyApplicationsPage />} />
            <Route path="property/:id/inspection" element={<InspectionWizardPage />} />
            <Route path="property/:id/map" element={<Suspense fallback={null}><PropertyMapPage /></Suspense>} />
            <Route path="saved" element={<SavedPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="hosting" element={<HostingPage />} />
            <Route path="map" element={<Suspense fallback={null}><MapPage /></Suspense>} />
            <Route path="feed" element={<FeedPage />} />
            <Route path="inspections" element={<MyInspectionsPage />} />
            <Route path="verify-phone" element={<PhoneVerificationPage />} />
            <Route path="hosting/new/wizard" element={<ListPropertyPage />} />
            <Route path="hosting/edit/:id" element={<ListPropertyPage />} />
            <Route path="hosting/new" element={<ListingIntroPage />} />
            <Route path="hosting/verification" element={<VerificationCenterPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="blocked-users" element={<BlockedUsersPage />} />
            <Route path="hosts/:id" element={<HostProfilePage />} />
            <Route path="endorse" element={<EndorsementPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="privacy" element={<PrivacyPolicyPage />} />
            <Route path="delete-account" element={<DeleteAccountPage />} />
            <Route path="*" element={<PlaceholderPage icon="404" title="Page Not Found" description="The page you're looking for doesn't exist." />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
