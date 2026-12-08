import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  Cake,
  CalendarCheck,
  ChevronRight,
  FileBarChart,
  Gem,
  HeartHandshake,
  MessageCircle,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
import {
  computeAbsenteeAlerts,
  computeFamilyVisitReminders,
  getUpcomingSpecialDays,
  makeWhatsAppLink,
} from '../utils/helpers';

function getGreetingKey(): 'home.goodMorning' | 'home.goodAfternoon' | 'home.goodEvening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'home.goodMorning';
  if (hour < 17) return 'home.goodAfternoon';
  return 'home.goodEvening';
}

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, selectedChurchId, profile, firebaseUser } = useApp();
  const [quickDrawerOpen, setQuickDrawerOpen] = useState(false);

  const displayName =
    profile?.display_name ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'Pastor';

  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

  const pendingApprovalsCount = useMemo(() => {
    return scopedBundles
      .filter((b) => b.myRole === 'Owner')
      .reduce(
        (acc, b) =>
          acc + b.pendingChanges.filter((p) => p.status === 'pending').length,
        0
      );
  }, [scopedBundles]);

  const specialDays = useMemo(() => {
    const allMembers = scopedBundles.flatMap((b) =>
      b.members.map((m) => ({
        member: m,
        churchId: b.church.id,
        churchName: b.church.name,
      }))
    );
    return getUpcomingSpecialDays(allMembers, 7);
  }, [scopedBundles]);

  // STRICT MAIN WORSHIP ONLY
  const mainAttendanceStats = useMemo(() => {
    let totalLastAttended = 0;
    let totalLastAbsent = 0;
    let totalYellow = 0;
    let totalRed = 0;
    let hasMainSession = false;

    for (const b of scopedBundles) {
      const res = computeAbsenteeAlerts(
        b.members,
        b.sessions,
        b.church.id,
        b.church.name
      );
      if (res.lastMainSession) {
        hasMainSession = true;
        totalLastAttended += res.lastMainAttended;
        totalLastAbsent += res.lastMainAbsentCount;
        totalYellow += res.yellowCount;
        totalRed += res.redCount;
      }
    }

    return {
      hasMainSession,
      totalLastAttended,
      totalLastAbsent,
      totalYellow,
      totalRed,
    };
  }, [scopedBundles]);

  const visitStats = useMemo(() => {
    let overdue = 0;
    let dueSoon = 0;
    for (const b of scopedBundles) {
      const res = computeFamilyVisitReminders(
        b.members,
        b.church.id,
        b.church.name
      );
      overdue += res.overdue.length;
      dueSoon += res.dueSoon.length;
    }
    return { overdue, dueSoon };
  }, [scopedBundles]);

  const quickActions = [
    {
      label: t('nav.attendance'),
      icon: CalendarCheck,
      to: '/attendance',
      cardStyle:
        'border-emerald-200/90 hover:border-emerald-400 dark:border-[#22C55E]/35 dark:hover:border-[#22C55E]/70 dark:shadow-[0_0_15px_-4px_rgba(34,197,94,0.28)]',
      iconWrapStyle:
        'bg-emerald-500/12 text-emerald-600 dark:bg-[#15803D]/30 dark:text-[#4ADE80] dark:ring-1 dark:ring-[#22C55E]/40',
    },
    {
      label: t('members.logVisit'),
      icon: Plus,
      to: '/visits?tab=log',
      cardStyle:
        'border-amber-200/90 hover:border-amber-400 dark:border-[#F59E0B]/35 dark:hover:border-[#F59E0B]/70 dark:shadow-[0_0_15px_-4px_rgba(245,158,11,0.28)]',
      iconWrapStyle:
        'bg-amber-500/12 text-amber-600 dark:bg-[#D97706]/25 dark:text-[#FCD34D] dark:ring-1 dark:ring-[#F59E0B]/40',
    },
    {
      label: t('nav.members'),
      icon: Users,
      to: '/members',
      cardStyle:
        'border-cyan-200/90 hover:border-cyan-400 dark:border-[#06B6D4]/35 dark:hover:border-[#06B6D4]/70 dark:shadow-[0_0_15px_-4px_rgba(6,182,212,0.3)]',
      iconWrapStyle:
        'bg-cyan-500/12 text-cyan-700 dark:bg-[#06B6D4]/20 dark:text-[#2DD4BF] dark:ring-1 dark:ring-[#06B6D4]/40',
    },
    {
      label: t('nav.reports'),
      icon: FileBarChart,
      to: '/reports',
      cardStyle:
        'border-blue-200/90 hover:border-blue-400 dark:border-[#3B82F6]/35 dark:hover:border-[#3B82F6]/70 dark:shadow-[0_0_15px_-4px_rgba(59,130,246,0.28)]',
      iconWrapStyle:
        'bg-blue-500/12 text-blue-600 dark:bg-[#2563EB]/25 dark:text-[#60A5FA] dark:ring-1 dark:ring-[#3B82F6]/40',
    },
  ];

  return (
    <div className="space-y-3 lg:space-y-4">
      <ChurchSelectorBar />

      {/* Welcome Bar */}
      <div className="app-section neon-glow-cyan px-4 py-3.5 sm:px-5 sm:py-4">
        <p className="text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
          {t(getGreetingKey())},{' '}
          <span className="text-[#0F766E] dark:text-[#2DD4BF]">{displayName}</span>
        </p>
        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-[#94A3B8] sm:text-sm">
          {t('home.welcomeToApp')}
        </p>
      </div>

      {/* 1. Pending Manager Approvals Slim Alert */}
      {pendingApprovalsCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('/approvals')}
          className="app-section neon-glow-amber flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:bg-[#D97706]/25 dark:text-[#FCD34D] dark:ring-1 dark:ring-[#F59E0B]/40">
              <Bell className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {t('home.pendingApprovalsTitle')}
              </p>
              <p className="text-xs font-medium text-amber-700 dark:text-[#FCD34D]">
                {t('home.changesWaiting', { count: pendingApprovalsCount })}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-[#94A3B8]" />
        </button>
      )}

      {/* Action Bento Bar (100px rounded-2xl pills with colored borders & glows) */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.to}
              type="button"
              onClick={() => navigate(act.to)}
              className={`app-section flex h-[96px] flex-col items-center justify-center gap-2 rounded-2xl px-1.5 text-center transition duration-150 active:scale-95 sm:h-[104px] ${act.cardStyle}`}
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${act.iconWrapStyle}`}
              >
                <Icon className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="max-w-full truncate px-1 text-[11px] font-semibold text-slate-800 dark:text-white sm:text-xs">
                {act.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Worship Attendance & Alerts Widget (Green Glow) */}
      <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
        <button
          type="button"
          onClick={() => navigate('/attendance?tab=alerts')}
          className="app-section neon-glow-green flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:bg-[#15803D]/30 dark:text-[#4ADE80] dark:ring-1 dark:ring-[#22C55E]/40">
              <CalendarCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t('home.mainWorshipTitle')}
              </p>
              {!mainAttendanceStats.hasMainSession ? (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                  {t('home.noMainSessionYet')}
                </p>
              ) : (
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-[#15803D]/30 dark:text-[#4ADE80]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                    {mainAttendanceStats.totalLastAttended} {t('attendance.present')}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 font-semibold text-red-600 dark:bg-[#DC2626]/20 dark:text-[#F87171]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                    {mainAttendanceStats.totalLastAbsent} {t('attendance.absent')}
                  </span>
                  {(mainAttendanceStats.totalYellow > 0 || mainAttendanceStats.totalRed > 0) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                      {mainAttendanceStats.totalYellow + mainAttendanceStats.totalRed} alerts
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-[#94A3B8]" />
        </button>

        {/* House Visits Reminder Widget (Amber/Red Glow) */}
        <button
          type="button"
          onClick={() => navigate('/visits?tab=needs')}
          className={`app-section ${visitStats.overdue > 0 ? 'neon-glow-red' : 'neon-glow-amber'} flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:scale-[0.99]`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                visitStats.overdue > 0
                  ? 'bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171] dark:ring-1 dark:ring-[#EF4444]/40'
                  : 'bg-amber-500/15 text-amber-600 dark:bg-[#D97706]/25 dark:text-[#FCD34D] dark:ring-1 dark:ring-[#F59E0B]/40'
              }`}
            >
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t('home.visitReminderTitle')}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 font-semibold text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                  {visitStats.dueSoon} {t('home.dueSoon')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2 py-0.5 font-semibold text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                  {visitStats.overdue} {t('home.overdue')}
                </span>
              </div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-[#94A3B8]" />
        </button>
      </div>

      {/* Special Days List (Blue/Cyan Glow) */}
      <div className="app-section neon-glow-blue overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/[0.07]">
          <Cake className="h-4 w-4 text-[#0082E6] dark:text-[#3B82F6]" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t('home.specialDaysTitle')}
          </h2>
        </div>

        {specialDays.length === 0 ? (
          <p className="px-4 py-4 text-xs text-slate-500 dark:text-[#94A3B8]">
            {t('home.noSpecialDays')}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {specialDays.map((item) => {
              const phone = item.member.whatsapp || item.member.phone;
              const wishMsg =
                item.type === 'birthday'
                  ? t('home.birthdayWishMsg', { name: item.member.name })
                  : t('home.anniversaryWishMsg', { name: item.member.name });
              return (
                <div
                  key={`${item.member.id}_${item.type}`}
                  className="flex items-center justify-between gap-2.5 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={item.member.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {item.member.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#0082E6] dark:text-[#2DD4BF]">
                          {item.type === 'birthday' ? (
                            <Cake className="h-3 w-3" />
                          ) : (
                            <Gem className="h-3 w-3" />
                          )}
                          {item.type === 'birthday'
                            ? t('home.birthday')
                            : t('home.anniversary')}
                        </span>
                        <span>•</span>
                        <span>
                          {item.daysUntil === 0
                            ? t('common.today')
                            : t('common.inDays', { count: item.daysUntil })}{' '}
                          ({item.displayDate})
                        </span>
                        {scopedBundles.length > 1 && (
                          <>
                            <span>•</span>
                            <span className="text-[#3B82F6] dark:text-[#60A5FA]">
                              {item.churchName}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {phone && (
                    <a
                      href={makeWhatsAppLink(phone, wishMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/12 text-emerald-700 transition active:scale-95 dark:bg-[#15803D]/25 dark:text-[#4ADE80] dark:shadow-[0_0_12px_-3px_rgba(34,197,94,0.35)] sm:w-auto sm:gap-1.5 sm:px-3"
                      aria-label={t('home.sendWish')}
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span className="hidden text-xs font-semibold sm:inline">
                        {t('home.sendWish')}
                      </span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Circular Neon-Cyan FAB Overlay */}
      <button
        type="button"
        onClick={() => setQuickDrawerOpen(true)}
        aria-label="Quick Actions"
        className="app-fab"
      >
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </button>

      {/* Quick Actions Drawer / Modal */}
      {quickDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="app-modal-panel max-w-md p-4 sm:p-5">
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/20 sm:hidden" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Quick Actions
              </h2>
              <button
                type="button"
                onClick={() => setQuickDrawerOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  label: t('attendance.takeTab'),
                  desc: t('home.mainWorshipTitle'),
                  icon: CalendarCheck,
                  to: '/attendance',
                  glow: 'neon-glow-green',
                  iconColor: 'text-[#22C55E]',
                },
                {
                  label: t('visits.quickLogTab').replace(/^\+\s*/, ''),
                  desc: t('home.visitReminderTitle'),
                  icon: HeartHandshake,
                  to: '/visits?tab=log',
                  glow: 'neon-glow-amber',
                  iconColor: 'text-[#F59E0B]',
                },
                {
                  label: t('nav.members'),
                  desc: t('members.title'),
                  icon: Users,
                  to: '/members',
                  glow: 'neon-glow-cyan',
                  iconColor: 'text-[#06B6D4]',
                },
                {
                  label: t('nav.reports'),
                  desc: t('reports.title'),
                  icon: FileBarChart,
                  to: '/reports',
                  glow: 'neon-glow-blue',
                  iconColor: 'text-[#3B82F6]',
                },
                {
                  label: t('nav.churches'),
                  desc: t('church.manageTitle'),
                  icon: Building2,
                  to: '/churches',
                  glow: 'neon-glow-cyan',
                  iconColor: 'text-[#2DD4BF]',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setQuickDrawerOpen(false);
                      navigate(item.to);
                    }}
                    className={`${item.glow} flex items-center justify-between rounded-2xl border border-slate-200/70 px-3.5 py-3 text-left transition active:scale-[0.99] dark:border-white/[0.08]`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 shrink-0 ${item.iconColor}`} />
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 dark:text-[#94A3B8]" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
