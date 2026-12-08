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
import { getGreetingKey, getInitials } from '../utils/helpers';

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
  const [photoLoadError, setPhotoLoadError] = useState(false);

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

  const userPhotoUrl =
    profile?.photo_url !== undefined
      ? profile.photo_url
      : firebaseUser?.photoURL || '';

  useEffect(() => {
    setPhotoLoadError(false);
  }, [userPhotoUrl]);

  const showUserPhoto = Boolean(userPhotoUrl && !photoLoadError);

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

  const renderProfileAvatar = () => (
    <button
      type="button"
      onClick={() => navigate('/settings')}
      aria-label={t('nav.settings')}
      title={t('nav.settings')}
      className="shrink-0 rounded-2xl transition active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#7DD3FC]/50"
    >
      {showUserPhoto ? (
        <img
          src={userPhotoUrl}
          alt={displayName}
          onError={() => setPhotoLoadError(true)}
          className="h-11 w-11 rounded-2xl border border-slate-300/70 object-cover shadow-sm dark:border-white/20"
        />
      ) : (
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-300/70 bg-gradient-to-br from-[#E2E8F0] to-[#CBD5E1] text-xs font-bold text-[#0F1E2E] shadow-sm dark:border-white/20 dark:from-[#223A4E] dark:to-[#162A3A] dark:text-[#F8FAFC]">
          {getInitials(displayName)}
        </span>
      )}
    </button>
  );

  return (
    <div className="app-canvas flex h-[100dvh] flex-col overflow-hidden transition-colors duration-200 lg:h-auto lg:min-h-screen lg:flex-row lg:overflow-visible">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white/90 lg:backdrop-blur-md dark:lg:border-[rgba(148,179,204,0.14)] dark:lg:bg-[#0C1926]/95">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200/70 px-4 dark:border-[rgba(148,179,204,0.12)]">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0F1E2E] text-white shadow-sm dark:bg-[rgba(34,58,78,0.85)] dark:text-[#7DD3FC]">
            <CrossLogo className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
              {t('app.name')}
            </p>
            <p className="truncate text-[11px] text-[#475569] dark:text-[#94AFC4]">
              {displayName}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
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
                    `flex min-h-[42px] items-center justify-between rounded-[18px] px-3.5 py-2 text-sm font-medium transition duration-150 ${
                      isActive
                        ? 'bg-[#0F1E2E] font-semibold text-[#F8FAFC] shadow-sm dark:bg-[#DCE4EC] dark:text-[#0F1E2E]'
                        : 'text-[#475569] hover:bg-slate-200/60 hover:text-[#0F1E2E] dark:text-[#94AFC4] dark:hover:bg-[rgba(34,58,78,0.65)] dark:hover:text-[#F8FAFC]'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="rounded-full bg-[#EAB308] px-2 py-0.5 text-[10px] font-bold text-[#0F1E2E]">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
        </nav>

        <div className="space-y-2.5 border-t border-slate-200/70 p-3.5 dark:border-[rgba(148,179,204,0.12)]">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-[rgba(148,179,204,0.16)] dark:bg-[#0F202E]">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                theme === 'dark'
                  ? 'bg-[#DCE4EC] text-[#0F1E2E] shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-[#94AFC4]'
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
                  ? 'bg-[#0F1E2E] text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-[#94AFC4]'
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
        <header className="shrink-0 border-b border-slate-200/70 bg-white/85 backdrop-blur-md dark:border-[rgba(148,179,204,0.12)] dark:bg-[#0D1B2A]/85 lg:sticky lg:top-0 lg:z-30">
          <div className="mx-auto flex min-h-[60px] max-w-5xl items-center justify-between gap-2 px-3.5 py-1.5 lg:h-16 lg:px-5">
            {/* Mobile Left: Back button or Profile Photo + Greeting / Screen Title */}
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              {mobileHeaderInfo.showBack ? (
                <button
                  type="button"
                  onClick={() => navigate(mobileHeaderInfo.backTo || (-1 as never))}
                  aria-label={t('common.back')}
                  className="-ml-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0F1E2E] active:bg-slate-100 dark:text-[#7DD3FC] dark:active:bg-white/10"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              ) : mobileHeaderInfo.isHome ? (
                <>
                  {renderProfileAvatar()}
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-[#475569] dark:text-[#94AFC4]">
                      {t(greetingKey)},
                    </p>
                    <p className="truncate text-sm font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-base">
                      {displayName}
                    </p>
                  </div>
                </>
              ) : (
                <h1 className="truncate text-[17px] font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
                  {mobileHeaderInfo.title}
                </h1>
              )}
            </div>

            <div className="hidden items-center gap-3 lg:flex">
              {mobileHeaderInfo.isHome ? (
                <>
                  {renderProfileAvatar()}
                  <div>
                    <p className="text-[11px] font-medium text-[#475569] dark:text-[#94AFC4]">
                      {t(greetingKey)},
                    </p>
                    <p className="text-sm font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
                      {displayName}
                    </p>
                  </div>
                </>
              ) : (
                <span className="text-xs font-medium text-[#475569] dark:text-[#94AFC4]">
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
                    className="h-8 max-w-[132px] appearance-none truncate rounded-full border border-slate-200/90 bg-[#E2E8F0] pl-3 pr-6 text-[11px] font-semibold text-[#0F1E2E] focus:outline-none dark:border-[rgba(148,179,204,0.2)] dark:bg-[#DCE4EC] dark:text-[#0F1E2E]"
                  >
                    <option value="all">{t('church.allChurches')}</option>
                    {churches.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#0F1E2E]" />
                </div>
              )}

              {/* Mobile subtle sync dot */}
              <span
                title={syncStatus}
                className={`h-2 w-2 rounded-full lg:hidden ${
                  syncStatus === 'offline'
                    ? 'bg-[#F59E0B]'
                    : syncStatus === 'syncing'
                      ? 'animate-pulse bg-[#38BDF8]'
                      : 'bg-[#10B981]'
                }`}
              />

              {/* Notifications / Approvals Bell Icon */}
              <button
                type="button"
                onClick={handleBellClick}
                aria-label={t('nav.approvals')}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-[#E2E8F0]/75 text-[#0F1E2E] transition active:scale-95 dark:border-[rgba(148,179,204,0.18)] dark:bg-[rgba(34,58,78,0.85)] dark:text-[#F8FAFC]"
              >
                <Bell className="h-[17px] w-[17px]" />
                {totalBellBadge > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[9px] font-bold text-white">
                    {totalBellBadge}
                  </span>
                )}
              </button>

              {/* Hamburger Menu Icon */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={t('nav.more')}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-[#E2E8F0]/75 text-[#0F1E2E] transition active:scale-95 dark:border-[rgba(148,179,204,0.18)] dark:bg-[rgba(34,58,78,0.85)] dark:text-[#F8FAFC]"
              >
                <Menu className="h-[17px] w-[17px]" />
              </button>
            </div>
          </div>

          {totalIncoming > 0 && (
            <div className="border-t border-amber-500/20 bg-amber-50/90 px-3.5 py-1.5 dark:border-[rgba(148,179,204,0.14)] dark:bg-[rgba(27,46,62,0.9)] lg:px-5">
              <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 text-[11px] font-medium text-amber-900 dark:text-[#F8FAFC] sm:text-xs">
                <span className="truncate">
                  {t('invites.pendingBannerTitle')} ({totalIncoming})
                </span>
                <button
                  type="button"
                  onClick={() => setInvitesModalOpen(true)}
                  className="shrink-0 rounded-full bg-[#EAB308] px-3 py-0.5 text-[11px] font-semibold text-[#0F1E2E]"
                >
                  {t('home.reviewNow')}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Scrollable App Body */}
        <main className="mx-auto w-full max-w-5xl flex-1 overflow-y-auto overscroll-contain px-3.5 pb-24 pt-3.5 lg:overflow-visible lg:px-5 lg:pb-10 lg:pt-5">
          <Outlet />
        </main>
      </div>

      {/* Native Mobile Bottom Tab Bar (#0C1926 in dark mode, crisp white + sky dot indicator) */}
      <nav className="shrink-0 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-[rgba(148,179,204,0.14)] dark:bg-[#0C1926] lg:hidden">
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
                  return `relative flex h-[60px] flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium transition ${
                    active
                      ? 'text-[#0F1E2E] dark:text-[#FFFFFF]'
                      : 'text-[#64748B] hover:text-[#0F1E2E] dark:text-[#7C96AB] dark:hover:text-[#F8FAFC]'
                  }`;
                }}
              >
                {({ isActive }) => {
                  const active = isActive || (isMore && isMoreSubRoute);
                  return (
                    <>
                      <Icon
                        className="h-5 w-5"
                        strokeWidth={active ? 2.25 : 1.75}
                      />
                      <span
                        className={`max-w-full truncate leading-tight ${
                          active ? 'font-semibold' : ''
                        }`}
                      >
                        {tab.label}
                      </span>
                      <span
                        className={`mt-0.5 h-1.5 w-1.5 rounded-full transition-opacity ${
                          active
                            ? 'bg-[#0284C7] opacity-100 shadow-[0_0_8px_rgba(2,132,199,0.55)] dark:bg-[#7DD3FC] dark:shadow-[0_0_8px_#7DD3FC]'
                            : 'opacity-0'
                        }`}
                      />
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
        <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
          <div
            className="flex-1"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="flex h-full w-72 max-w-[82vw] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-[rgba(148,179,204,0.16)] dark:bg-[#0C1926]">
            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3.5 dark:border-[rgba(148,179,204,0.12)]">
              <div className="flex items-center gap-2.5 min-w-0">
                {showUserPhoto ? (
                  <img
                    src={userPhotoUrl}
                    alt={displayName}
                    onError={() => setPhotoLoadError(true)}
                    className="h-10 w-10 shrink-0 rounded-2xl border border-slate-300/60 object-cover dark:border-white/20"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0F1E2E] text-xs font-bold text-white dark:bg-[rgba(34,58,78,0.85)] dark:text-[#F8FAFC]">
                    {getInitials(displayName)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0F1E2E] dark:text-[#F8FAFC]">
                    {t('app.name')}
                  </p>
                  <p className="truncate text-[11px] text-[#475569] dark:text-[#94AFC4]">
                    {displayName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94AFC4] dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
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
                        `flex items-center justify-between rounded-[18px] px-3.5 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? 'bg-[#0F1E2E] font-semibold text-[#F8FAFC] shadow-sm dark:bg-[#DCE4EC] dark:text-[#0F1E2E]'
                            : 'text-[#475569] hover:bg-slate-100 dark:text-[#94AFC4] dark:hover:bg-[rgba(34,58,78,0.65)] dark:hover:text-[#F8FAFC]'
                        }`
                      }
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge ? (
                        <span className="rounded-full bg-[#EAB308] px-2 py-0.5 text-[10px] font-bold text-[#0F1E2E]">
                          {item.badge}
                        </span>
                      ) : null}
                    </NavLink>
                  );
                })}
            </nav>

            <div className="space-y-3 border-t border-slate-200/70 p-4 dark:border-[rgba(148,179,204,0.12)]">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-[rgba(148,179,204,0.16)] dark:bg-[#0F202E]">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                    theme === 'dark'
                      ? 'bg-[#DCE4EC] text-[#0F1E2E] shadow-sm'
                      : 'text-slate-500 dark:text-[#94AFC4]'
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
                      ? 'bg-[#0F1E2E] text-white shadow-sm'
                      : 'text-slate-500 dark:text-[#94AFC4]'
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
