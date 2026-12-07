import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarCheck,
  CheckSquare,
  FileBarChart,
  HeartHandshake,
  Home,
  Menu,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { SyncBadge } from './SyncBadge';
import { PendingInvitesModal } from './PendingInvitesModal';

export const Layout: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    bundles,
    pendingInvites,
    pendingIncomingTransfers,
    profile,
  } = useApp();

  const [invitesModalOpen, setInvitesModalOpen] = useState(false);

  const isOwnerOfAny = useMemo(
    () => bundles.some((b) => b.myRole === 'Owner'),
    [bundles]
  );

  const pendingApprovalsCount = useMemo(() => {
    return bundles
      .filter((b) => b.myRole === 'Owner')
      .reduce(
        (acc, b) =>
          acc + b.pendingChanges.filter((p) => p.status === 'pending').length,
        0
      );
  }, [bundles]);

  const totalIncoming = pendingInvites.length + pendingIncomingTransfers.length;

  const mobileTabs = [
    { to: '/', label: t('nav.home'), icon: Home },
    { to: '/members', label: t('nav.members'), icon: Users },
    { to: '/visits', label: t('nav.visits'), icon: HeartHandshake },
    { to: '/attendance', label: t('nav.attendance'), icon: CalendarCheck },
    { to: '/more', label: t('nav.more'), icon: Menu },
  ];

  const desktopLinks = [
    { to: '/', label: t('nav.home'), icon: Home, show: true },
    { to: '/members', label: t('nav.members'), icon: Users, show: true },
    { to: '/visits', label: t('nav.visits'), icon: HeartHandshake, show: true },
    { to: '/attendance', label: t('nav.attendance'), icon: CalendarCheck, show: true },
    { to: '/reports', label: t('nav.reports'), icon: FileBarChart, show: true },
    {
      to: '/approvals',
      label: t('nav.approvals'),
      icon: CheckSquare,
      show: isOwnerOfAny,
      badge: pendingApprovalsCount,
    },
    { to: '/churches', label: t('nav.churches'), icon: Building2, show: true },
    { to: '/settings', label: t('nav.settings'), icon: Settings, show: true },
  ];

  const isMoreSubRoute =
    location.pathname.startsWith('/more') ||
    location.pathname.startsWith('/reports') ||
    location.pathname.startsWith('/approvals') ||
    location.pathname.startsWith('/churches') ||
    location.pathname.startsWith('/managers') ||
    location.pathname.startsWith('/transfer') ||
    location.pathname.startsWith('/past-churches') ||
    location.pathname.startsWith('/settings');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F8FAFC] lg:flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white dark:lg:border-slate-800 dark:lg:bg-[#111827]">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {t('app.name')}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {profile?.display_name || t('app.subtitle')}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {desktopLinks
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-teal-600/10 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-slate-950">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <SyncBadge />
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/90">
          <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-3 sm:h-14 sm:px-4">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 sm:h-8 sm:w-8">
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {t('app.name')}
              </span>
            </div>

            <div className="hidden lg:block">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {t('app.subtitle')}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="lg:hidden">
                <SyncBadge />
              </div>

              {isOwnerOfAny && (
                <button
                  type="button"
                  onClick={() => navigate('/approvals')}
                  aria-label={t('nav.approvals')}
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:h-10 sm:w-10 sm:rounded-xl"
                >
                  <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                  {pendingApprovalsCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950 sm:h-5 sm:min-w-[20px] sm:text-[11px]">
                      {pendingApprovalsCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>

          {totalIncoming > 0 && (
            <div className="border-t border-teal-500/30 bg-teal-500/15 px-3 py-1.5 sm:px-4 sm:py-2">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 text-[11px] font-medium text-teal-900 dark:text-teal-200 sm:text-xs">
                <span className="truncate">
                  {t('invites.pendingBannerTitle')} ({totalIncoming})
                </span>
                <button
                  type="button"
                  onClick={() => setInvitesModalOpen(true)}
                  className="shrink-0 rounded-md bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950 sm:rounded-lg sm:px-3 sm:text-xs"
                >
                  {t('home.reviewNow')}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-16 pt-3 sm:px-4 sm:pb-24 sm:pt-4 lg:pb-8 lg:pt-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Sticky 5-Tab Bottom Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95 lg:hidden">
        <div className="grid grid-cols-5">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const isMore = tab.to === '/more';
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                className={({ isActive }) => {
                  const active = isActive || (isMore && isMoreSubRoute);
                  return `flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 py-1 text-[10px] font-medium transition ${
                    active
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`;
                }}
              >
                {({ isActive }) => {
                  const active = isActive || (isMore && isMoreSubRoute);
                  return (
                    <>
                      <span
                        className={`flex items-center justify-center rounded-full px-2.5 py-0.5 transition ${
                          active ? 'bg-teal-500/15 dark:bg-teal-400/15' : ''
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="max-w-full truncate leading-tight">
                        {tab.label}
                      </span>
                    </>
                  );
                }}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <PendingInvitesModal
        isOpen={invitesModalOpen}
        onClose={() => setInvitesModalOpen(false)}
      />
    </div>
  );
};
