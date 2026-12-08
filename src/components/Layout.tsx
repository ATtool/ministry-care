import React, { useEffect, useMemo, useState } from 'react';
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
  Moon,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { SyncBadge } from './SyncBadge';
import { PendingInvitesModal } from './PendingInvitesModal';
import { CrossLogo } from './CrossLogo';
import { getGreetingKey } from '../utils/helpers';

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
    firebaseUser,
    theme,
    setTheme,
    timezone,
  } = useApp();

  const [invitesModalOpen, setInvitesModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const displayName =
    profile?.display_name ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    t('app.subtitle');
  const greetingKey = getGreetingKey(timezone, now);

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
  const totalBellBadge = (isOwnerOfAny ? pendingApprovalsCount : 0) + totalIncoming;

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

  const handleBellClick = () => {
    if (isOwnerOfAny) {
      navigate('/approvals');
    } else {
      setInvitesModalOpen(true);
    }
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#F4F7FB] text-[#0F172A] transition-colors duration-200 dark:bg-[#080B11] dark:text-white lg:h-auto lg:min-h-screen lg:flex-row lg:overflow-visible">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white dark:lg:border-white/[0.08] dark:lg:bg-[#0D0E13]">
        <div className="flex h-14 items-center gap-3 border-b border-slate-100 px-4 dark:border-white/[0.06]">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#002E6E] text-white shadow-sm dark:bg-[#111317] dark:text-[#06B6D4] dark:ring-1 dark:ring-[#06B6D4]/40 dark:shadow-[0_0_15px_-3px_rgba(6,182,212,0.4)]">
            <CrossLogo className="h-4 w-4 text-[#00BAF2] dark:text-[#2DD4BF]" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-[#002E6E] dark:text-white">
              {t('app.name')}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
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
                    `flex min-h-[42px] items-center justify-between rounded-2xl px-3.5 py-2 text-sm font-medium transition duration-150 ${
                      isActive
                        ? 'border-l-4 border-l-[#0082E6] bg-[#0082E6]/10 font-semibold text-[#002E6E] dark:border-l-[#14B8A6] dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF] dark:shadow-[0_0_15px_-4px_rgba(20,184,166,0.35)]'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:bg-[#111317] dark:hover:text-white'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-bold text-[#080B11] shadow-[0_0_10px_rgba(245,158,11,0.45)]">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
        </nav>

        <div className="space-y-2.5 border-t border-slate-100 p-3.5 dark:border-white/[0.06]">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-slate-50 p-1.5 dark:border-white/[0.08] dark:bg-[#111317]">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                theme === 'dark'
                  ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                  : 'text-slate-500 hover:text-slate-800 dark:text-[#94A3B8]'
              }`}
            >
              <Moon className="h-3 w-3" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                theme === 'light'
                  ? 'bg-[#0082E6] text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-[#94A3B8]'
              }`}
            >
              <Sun className="h-3 w-3" />
              <span>Day</span>
            </button>
          </div>
          <SyncBadge />
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-0 flex-1 flex-col lg:pl-64">
        {/* Native Mobile App Bar / Desktop Header */}
        <header className="shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0D0E13]/95 lg:sticky lg:top-0 lg:z-30">
          <div className="mx-auto flex h-[54px] max-w-5xl items-center justify-between gap-2 px-3.5 lg:h-14 lg:px-5">
            {/* Mobile Left: Back button or App/Screen Title */}
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              {mobileHeaderInfo.showBack ? (
                <button
                  type="button"
                  onClick={() => navigate(mobileHeaderInfo.backTo || (-1 as never))}
                  aria-label={t('common.back')}
                  className="-ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-700 active:bg-slate-100 dark:text-[#2DD4BF] dark:active:bg-white/10"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              ) : mobileHeaderInfo.isHome ? (
                <>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#002E6E] text-white dark:bg-[#111317] dark:text-[#06B6D4] dark:ring-1 dark:ring-[#06B6D4]/40 dark:shadow-[0_0_12px_-2px_rgba(6,182,212,0.45)]">
                    <CrossLogo className="h-4 w-4 text-[#00BAF2] dark:text-[#2DD4BF]" />
                  </div>
                  <p className="min-w-0 truncate text-[13.5px] font-bold tracking-tight text-[#002E6E] dark:text-white sm:text-[15px]">
                    {t(greetingKey)},{' '}
                    <span className="text-[#0F766E] dark:text-[#2DD4BF]">
                      {displayName}
                    </span>
                  </p>
                </>
              ) : (
                <h1 className="truncate text-[17px] font-bold tracking-tight text-[#002E6E] dark:text-white">
                  {mobileHeaderInfo.title}
                </h1>
              )}
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              {mobileHeaderInfo.isHome ? (
                <p className="text-sm font-semibold tracking-tight text-[#002E6E] dark:text-white">
                  {t(greetingKey)},{' '}
                  <span className="text-[#0F766E] dark:text-[#2DD4BF]">
                    {displayName}
                  </span>
                </p>
              ) : (
                <span className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('app.subtitle')}
                </span>
              )}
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
                    className="h-7 max-w-[130px] appearance-none truncate rounded-full border border-[#14B8A6]/40 bg-[#14B8A6] pl-2.5 pr-6 text-[11px] font-semibold text-[#080B11] shadow-[0_0_12px_-3px_rgba(20,184,166,0.5)] focus:outline-none"
                  >
                    <option value="all">{t('church.allChurches')}</option>
                    {churches.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#080B11]" />
                </div>
              )}

              {/* Mobile subtle sync dot */}
              <span
                title={syncStatus}
                className={`h-2 w-2 rounded-full lg:hidden ${
                  syncStatus === 'offline'
                    ? 'bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]'
                    : syncStatus === 'syncing'
                      ? 'animate-pulse bg-[#06B6D4] shadow-[0_0_8px_#06B6D4]'
                      : 'bg-[#22C55E] shadow-[0_0_8px_#22C55E]'
                }`}
              />

              {/* Gold/Yellow Bell Icon at top-right */}
              <button
                type="button"
                onClick={handleBellClick}
                aria-label={t('nav.approvals')}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/10 text-amber-600 transition active:scale-95 dark:border-[#FCD34D]/25 dark:bg-[#111317] dark:text-[#FCD34D] dark:shadow-[0_0_12px_-3px_rgba(252,211,77,0.35)]"
              >
                <Bell className="h-[17px] w-[17px]" />
                {totalBellBadge > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[9px] font-bold text-white shadow-[0_0_8px_rgba(239,68,68,0.6)]">
                    {totalBellBadge}
                  </span>
                )}
              </button>

              {/* Gold/Yellow Hamburger Menu Icon at top-right */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={t('nav.more')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/10 text-amber-600 transition active:scale-95 dark:border-[#FCD34D]/25 dark:bg-[#111317] dark:text-[#FCD34D] dark:shadow-[0_0_12px_-3px_rgba(252,211,77,0.35)]"
              >
                <Menu className="h-[17px] w-[17px]" />
              </button>
            </div>
          </div>

          {totalIncoming > 0 && (
            <div className="border-t border-amber-500/25 bg-amber-50/90 px-3.5 py-1.5 dark:border-[#F59E0B]/25 dark:bg-[#111317] lg:px-5">
              <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 text-[11px] font-medium text-amber-900 dark:text-[#FCD34D] sm:text-xs">
                <span className="truncate">
                  {t('invites.pendingBannerTitle')} ({totalIncoming})
                </span>
                <button
                  type="button"
                  onClick={() => setInvitesModalOpen(true)}
                  className="shrink-0 rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[11px] font-semibold text-[#080B11] shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                >
                  {t('home.reviewNow')}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Scrollable App Body on Mobile */}
        <main className="mx-auto w-full max-w-5xl flex-1 overflow-y-auto overscroll-contain px-3 pb-24 pt-3 lg:overflow-visible lg:px-5 lg:pb-10 lg:pt-5">
          <Outlet />
        </main>
      </div>

      {/* Native Mobile Bottom Tab Bar (Pure Dark with Gold active & Soft Cyan inactive) */}
      <nav className="shrink-0 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-white/[0.08] dark:bg-[#080B11]/95 lg:hidden">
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
                  return `relative flex h-[56px] flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium transition ${
                    active
                      ? 'text-[#0082E6] dark:text-[#FCD34D] dark:drop-shadow-[0_0_8px_rgba(252,211,77,0.5)]'
                      : 'text-slate-400 hover:text-slate-600 dark:text-[#06B6D4]/80 dark:hover:text-[#06B6D4]'
                  }`;
                }}
              >
                {({ isActive }) => {
                  const active = isActive || (isMore && isMoreSubRoute);
                  return (
                    <>
                      {active && (
                        <span className="absolute top-0 h-[2.5px] w-8 rounded-full bg-[#0082E6] dark:bg-[#FCD34D] dark:shadow-[0_0_10px_#FCD34D]" />
                      )}
                      <Icon
                        className="h-5 w-5"
                        strokeWidth={active ? 2.3 : 1.75}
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

      {/* Top-Right Hamburger Quick Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div
            className="flex-1"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="flex h-full w-72 max-w-[82vw] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#111317]">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#002E6E] text-white dark:bg-[#0D0E13] dark:text-[#06B6D4] dark:ring-1 dark:ring-[#06B6D4]/40">
                  <CrossLogo className="h-4 w-4 text-[#00BAF2] dark:text-[#2DD4BF]" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {t('app.name')}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {profile?.display_name || t('app.subtitle')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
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
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? 'border-l-4 border-l-[#0082E6] bg-[#0082E6]/10 font-semibold text-[#002E6E] dark:border-l-[#14B8A6] dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF]'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#181C24] dark:hover:text-white'
                        }`
                      }
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge ? (
                        <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-bold text-[#080B11]">
                          {item.badge}
                        </span>
                      ) : null}
                    </NavLink>
                  );
                })}
            </nav>

            <div className="space-y-3 border-t border-slate-100 p-4 dark:border-white/[0.08]">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50 p-1 dark:border-white/[0.08] dark:bg-[#0D0E13]">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                    theme === 'dark'
                      ? 'bg-[#14B8A6] text-[#080B11] shadow-[0_0_12px_-2px_rgba(20,184,166,0.5)]'
                      : 'text-slate-500 dark:text-[#94A3B8]'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                    theme === 'light'
                      ? 'bg-[#0082E6] text-white shadow-sm'
                      : 'text-slate-500 dark:text-[#94A3B8]'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Day</span>
                </button>
              </div>
              <SyncBadge />
            </div>
          </div>
        </div>
      )}

      <PendingInvitesModal
        isOpen={invitesModalOpen}
        onClose={() => setInvitesModalOpen(false)}
      />
    </div>
  );
};
