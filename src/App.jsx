import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { AppShell } from './components/layout/AppShell';
import { PageLoader } from './components/common/LoadingSkeleton';
import { AuthPage } from './pages/auth/AuthPage';
import { PairingPage } from './pages/auth/PairingPage';
import { UnauthorizedPage } from './pages/shared/UnauthorizedPage';
import { MessagesPage } from './pages/shared/MessagesPage';
import { BubuHomePage } from './pages/bubu/BubuHomePage';
import { BubuDiaryPage } from './pages/bubu/BubuDiaryPage';
import { BubuProgressPage } from './pages/bubu/BubuProgressPage';
import { BubuSettingsPage } from './pages/bubu/BubuSettingsPage';
import { DuduHomePage } from './pages/dudu/DuduHomePage';
import { DuduActivityPage } from './pages/dudu/DuduActivityPage';
import { DuduHistoryPage } from './pages/dudu/DuduHistoryPage';
import { DuduSettingsPage } from './pages/dudu/DuduSettingsPage';

function RoleRouter() {
  const { user, role, loading, isPairedCoupleMember, isUnauthorizedExtraUser } = useAuth();

  if (loading) return <PageLoader />;
  if (!user) return <AuthPage />;
  if (isUnauthorizedExtraUser) return <UnauthorizedPage />;
  if (!isPairedCoupleMember) return <PairingPage />;

  return (
    <DataProvider>
      <Routes>
        {role === 'bubu' ? (
          <Route path="/bubu" element={<AppShell />}>
            <Route index element={<BubuHomePage />} />
            <Route path="diary" element={<BubuDiaryPage />} />
            <Route path="progress" element={<BubuProgressPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="settings" element={<BubuSettingsPage />} />
          </Route>
        ) : null}

        {role === 'dudu' ? (
          <Route path="/dudu" element={<AppShell />}>
            <Route index element={<DuduHomePage />} />
            <Route path="activity" element={<DuduActivityPage />} />
            <Route path="history" element={<DuduHistoryPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="settings" element={<DuduSettingsPage />} />
          </Route>
        ) : null}

        <Route
          path="*"
          element={<Navigate to={role === 'dudu' ? '/dudu' : '/bubu'} replace />}
        />
      </Routes>
    </DataProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <RoleRouter />
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
