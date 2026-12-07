import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Building2,
  CalendarCheck,
  CheckSquare,
  ChevronDown,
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
    churches,
    selectedChurchId,
    setSelectedChurchId,
    syncStatus,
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

  const mobileHeaderInfo = useMemo(() => {
    const p = location.pathname;
    if (p === '/') return { title: t('app.name'), showBack: false, isHome: true, showChurchPicker: true };
    if (p.startsWith('/members')) return { title: t('nav.members'), showBack: false, isHome: false, showChurchPicker: true };
    if (p.startsWith('/visits')) return { title: t('nav.visits'), showBack: false, isHome: false, showChurchPicker: true };
    if (p.startsWith('/attendance')) return { title: t('nav.attendance'), showBack: false, isHome: false, showChurchPicker: true };
    if (p.startsWith('/more')) return { title: t('nav.more'), showBack: false, isHome: false, showChurchPicker: false };
    if (p.startsWith('/reports')) return { title: t('nav.reports'), showBack: true, backTo: '/more', isHome: false, showChurchPicker: true };
    if (p.startsWith('/approvals')) return { title: t('nav.approvals'), showBack: true, backTo: '/more', isHome: false, showChurchPicker: false };
    if (p.startsWith('/churches')) return { title: t('nav.churches'), showBack: true, backTo: '/more', isHome: false, showChurchPicker: false };
    if (p.startsWith('/managers')) return { title: t('managers.title'), showBack: true, backTo: '/churches', isHome: false, showChurchPicker: false };
    if (p.startsWith('/transfer')) return { title: t('transfer.title'), showBack: true, backTo: '/churches', isHome: false, showChurchPicker: false };
    if (p.startsWith('/past-churches')) return { title: t('transfer.archiveTitle'), showBack: true, backTo: '/churches', isHome: false, showChurchPicker: false };
    if (p.startsWith('/settings')) return { title: t('nav.settings'), showBack: true, backTo: '/more', isHome: false, showChurchPicker: false };
    return { title: t('app.name'), showBack: false, isHome: false, showChurchPicker: false };
  }, [location.pathname, t]);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#F2F5F9] text-[#0F172A] dark:bg-[#000000] dark:text-white lg:h-auto lg:min-h-screen lg:flex-row lg:overflow-visible">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white dark:lg:border-white/[0.08] dark:lg:bg-[#080809]">
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-100 px-4 dark:border-white/[0.06]">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#002E6E] text-white dark:bg-white dark:text-black">
            <Sparkles className="h-4 w-4 text-[#00BAF2] dark:text-black" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-[#002E6E] dark:text-white">
              {t('app.name')}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
              {profile?.display_name || t('app.subtitle')}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2.5">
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
                    `flex min-h-[40px] items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#00BAF2]/12 text-[#002E6E] font-semibold dark:bg-white/10 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-black">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
        </nav>

        <div className="border-t border-slate-100 p-3.5 dark:border-white/[0.06]">
          <SyncBadge />
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-0 flex-1 flex-col lg:pl-60">
        {/* Native Mobile App Bar / Desktop Header */}
        <header className="shrink-0 border-b border-slate-200/80 bg-white dark:border-white/[0.08] dark:bg-[#000000] lg:sticky lg:top-0 lg:z-30">
          <div className="mx-auto flex h-[52px] max-w-5xl items-center justify-between gap-2 px-3.5 lg:h-14 lg:px-5">
            {/* Mobile Left: Back button or App/Screen Title */}
            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              {mobileHeaderInfo.showBack ? (
                <button
                  type="button"
                  onClick={() => navigate(mobileHeaderInfo.backTo || -1 as never)}
                  aria-label={t('common.back')}
                  className="-ml-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-700 active:bg-slate-100 dark:text-white dark:active:bg-white/10"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              ) : mobileHeaderInfo.isHome ? (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#002E6E] text-white dark:bg-white dark:text-black">
                  <Sparkles className="h-3.5 w-3.5 text-[#00BAF2] dark:text-black" />
                </div>
              ) : null}
              <h1 className="truncate text-[17px] font-bold tracking-tight text-[#002E6E] dark:text-white">
                {mobileHeaderInfo.title}
              </h1>
            </div>

            <div className="hidden lg:block">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                {t('app.subtitle')}
              </span>
            </div>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-1.5">
              {/* Compact Mobile Church Picker inside App Bar */}
              {mobileHeaderInfo.showChurchPicker && churches.length > 1 && (
                <div className="relative lg:hidden">
                  <select
                    value={selectedChurchId}
                    onChange={(e) => setSelectedChurchId(e.target.value)}
                    aria-label={t('visits.selectChurch')}
                    className="h-7 max-w-[130px] appearance-none truncate rounded-full bg-[#EFF4FA] pl-2.5 pr-6 text-[11px] font-semibold text-[#002E6E] focus:outline-none dark:bg-[#161618] dark:text-white"
                  >
                    <option value="all">{t('church.allChurches')}</option>
                    {churches.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#002E6E] dark:text-zinc-400" />
                </div>
              )}

              {/* Mobile subtle sync dot */}
              <span
                title={syncStatus}
                className={`h-2 w-2 rounded-full lg:hidden ${
                  syncStatus === 'offline'
                    ? 'bg-amber-500'
                    : syncStatus === 'syncing'
                      ? 'animate-pulse bg-[#00BAF2]'
                      : 'bg-emerald-500'
                }`}
              />

              {isOwnerOfAny && (
                <button
                  type="button"
                  onClick={() => navigate('/approvals')}
                  aria-label={t('nav.approvals')}
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-700 active:bg-slate-100 dark:text-white dark:active:bg-white/10"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {pendingApprovalsCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-black">
                      {pendingApprovalsCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>

          {totalIncoming > 0 && (
            <div className="border-t border-[#00BAF2]/20 bg-[#EBF7FF] px-3.5 py-1.5 dark:border-white/10 dark:bg-[#141416] lg:px-5">
              <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 text-[11px] font-medium text-[#002E6E] dark:text-white sm:text-xs">
                <span className="truncate">
                  {t('invites.pendingBannerTitle')} ({totalIncoming})
                </span>
                <button
                  type="button"
                  onClick={() => setInvitesModalOpen(true)}
                  className="shrink-0 rounded-full bg-[#0082E6] px-2.5 py-0.5 text-[11px] font-semibold text-white dark:bg-white dark:text-black"
                >
                  {t('home.reviewNow')}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Scrollable App Body on Mobile */}
        <main className="mx-auto w-full max-w-5xl flex-1 overflow-y-auto overscroll-contain pb-6 pt-2 lg:overflow-visible lg:px-5 lg:pb-8 lg:pt-5">
          <Outlet />
        </main>
      </div>

      {/* Native Mobile Bottom Tab Bar (Docked in 100dvh flex shell) */}
      <nav className="shrink-0 border-t border-slate-200/80 bg-white pb-[env(safe-area-inset-bottom)] dark:border-white/[0.08] dark:bg-[#080809] lg:hidden">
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
                  return `flex h-[52px] flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium transition ${
                    active
                      ? 'text-[#0082E6] dark:text-white'
                      : 'text-slate-400 dark:text-zinc-500'
                  }`;
                }}
              >
                {({ isActive }) => {
                  const active = isActive || (isMore && isMoreSubRoute);
                  return (
                    <>
                      <Icon
                        className="h-5 w-5"
                        strokeWidth={active ? 2.2 : 1.7}
                      />
                      <span className={`max-w-full truncate leading-tight ${active ? 'font-semibold' : ''}`}>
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
