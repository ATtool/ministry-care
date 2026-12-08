import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { CrossLogo } from './components/CrossLogo';
import { ToastContainer } from './components/ToastContainer';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { MembersPage } from './pages/MembersPage';
import { VisitsPage } from './pages/VisitsPage';
import { AttendancePage } from './pages/AttendancePage';
import { MorePage } from './pages/MorePage';
import { ReportsPage } from './pages/ReportsPage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { ChurchesPage } from './pages/ChurchesPage';
import { ManagersPage } from './pages/ManagersPage';
import { TransferPage } from './pages/TransferPage';
import { PastChurchesPage } from './pages/PastChurchesPage';
import { SettingsPage } from './pages/SettingsPage';

const AppRoutes: React.FC = () => {
  const { firebaseUser, authLoading, churchesLoading, churches } = useApp();

  if (authLoading || (firebaseUser && churchesLoading)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F7FB] text-[#0F172A] dark:bg-[#080B11] dark:text-white">
        <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-[#0082E6] text-white shadow-lg dark:bg-[#111317] dark:text-[#06B6D4] dark:ring-1 dark:ring-[#06B6D4]/40 dark:shadow-[0_0_24px_rgba(6,182,212,0.35)]">
          <CrossLogo className="h-6 w-6" />
        </div>
        <p className="mt-3 text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
          Ministry Care...
        </p>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginPage />;
  }

  if (churches.length === 0) {
    return <OnboardingPage />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/members" element={<MembersPage />} />
        <Route path="/visits" element={<VisitsPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/more" element={<MorePage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/approvals" element={<ApprovalsPage />} />
        <Route path="/churches" element={<ChurchesPage />} />
        <Route path="/managers/:churchId" element={<ManagersPage />} />
        <Route path="/transfer" element={<TransferPage />} />
        <Route path="/past-churches" element={<PastChurchesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export function App() {
  return (
    <AppProvider>
      <HashRouter>
        <AppRoutes />
        <ToastContainer />
      </HashRouter>
    </AppProvider>
  );
}

export default App;
