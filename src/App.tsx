import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ToastContainer } from './components/ToastContainer';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { MembersPage } from './pages/MembersPage';
import { VisitsPage } from './pages/VisitsPage';
import { AttendancePage } from './pages/AttendancePage';
import { MorePage } from './pages/MorePage';
import { OfferingsPage } from './pages/OfferingsPage';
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F8FAFC]">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950">
          <Sparkles className="h-7 w-7" />
        </div>
        <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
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
        <Route path="/offerings" element={<OfferingsPage />} />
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
