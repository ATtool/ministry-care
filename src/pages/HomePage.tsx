import React, { useMemo } from 'react';
import {
  Bell,
  Cake,
  CalendarCheck,
  ChevronRight,
  FileBarChart,
  Gem,
  HeartHandshake,
  MessageCircle,
  Plus,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
import {
  computeAbsenteeAlerts,
  computeVisitReminders,
  getUpcomingSpecialDays,
  makeWhatsAppLink,
} from '../utils/helpers';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, selectedChurchId } = useApp();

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
      const res = computeVisitReminders(b.members, b.church.id, b.church.name);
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
    },
    {
      label: t('members.logVisit'),
      icon: Plus,
      to: '/visits?tab=log',
    },
    {
      label: t('nav.members'),
      icon: Users,
      to: '/members',
    },
    {
      label: t('nav.reports'),
      icon: FileBarChart,
      to: '/reports',
    },
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      <ChurchSelectorBar />

      {/* 1. Pending Manager Approvals Slim Strip */}
      {pendingApprovalsCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('/approvals')}
          className="mc-sheet flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:opacity-95 sm:px-4 sm:py-3"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Bell className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                {t('home.pendingApprovalsTitle')}
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                {t('home.changesWaiting', { count: pendingApprovalsCount })}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#0082E6] dark:text-white">
            {t('home.reviewNow')}
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </button>
      )}

      {/* Paytm-style Quick Actions Strip */}
      <div className="mc-sheet grid grid-cols-4 gap-1 px-2 py-3 sm:py-3.5">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.to}
              type="button"
              onClick={() => navigate(act.to)}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl py-1 transition active:scale-95"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0082E6]/10 text-[#0082E6] dark:bg-white/[0.08] dark:text-white sm:h-11 sm:w-11">
                <Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={1.9} />
              </span>
              <span className="max-w-full truncate px-1 text-[11px] font-medium text-slate-700 dark:text-zinc-300 sm:text-xs">
                {act.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Minimal Overview Strips (No nested colored boxes) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Main Worship Summary */}
        <div
          onClick={() => navigate('/attendance?tab=alerts')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigate('/attendance?tab=alerts');
          }}
          className="mc-sheet cursor-pointer p-3.5 transition hover:opacity-95 sm:p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-[#0082E6] dark:text-white" />
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                {t('home.mainWorshipTitle')}
              </h2>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
          </div>

          {!mainAttendanceStats.hasMainSession ? (
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              {t('home.noMainSessionYet')}
            </p>
          ) : (
            <div className="grid grid-cols-4 divide-x divide-slate-100 text-center dark:divide-white/[0.07]">
              <div className="px-1">
                <p className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                  {mainAttendanceStats.totalLastAttended}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-zinc-400 sm:text-[11px]">
                  {t('home.lastMainAttended')}
                </p>
              </div>
              <div className="px-1">
                <p className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                  {mainAttendanceStats.totalLastAbsent}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-zinc-400 sm:text-[11px]">
                  {t('home.lastWorshipAbsent')}
                </p>
              </div>
              <div className="px-1">
                <p className="flex items-center justify-center gap-1 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  {mainAttendanceStats.totalYellow}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-zinc-400 sm:text-[11px]">
                  {t('home.twoWeekYellow')}
                </p>
              </div>
              <div className="px-1">
                <p className="flex items-center justify-center gap-1 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  {mainAttendanceStats.totalRed}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-zinc-400 sm:text-[11px]">
                  {t('home.threeWeekRed')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* House Visit Reminders Summary */}
        <div
          onClick={() => navigate('/visits?tab=needs')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigate('/visits?tab=needs');
          }}
          className="mc-sheet cursor-pointer p-3.5 transition hover:opacity-95 sm:p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-[#0082E6] dark:text-white" />
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                {t('home.visitReminderTitle')}
              </h2>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-100 text-center dark:divide-white/[0.07]">
            <div className="px-2">
              <p className="flex items-center justify-center gap-1.5 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                {visitStats.dueSoon}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 sm:text-xs">
                {t('home.dueSoon')}
              </p>
            </div>
            <div className="px-2">
              <p className="flex items-center justify-center gap-1.5 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                {visitStats.overdue}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 sm:text-xs">
                {t('home.overdue')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Special Days Clean List */}
      <div className="mc-sheet p-3.5 sm:p-4">
        <div className="mb-2.5 flex items-center gap-2">
          <Cake className="h-4 w-4 text-[#0082E6] dark:text-white" />
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
            {t('home.specialDaysTitle')}
          </h2>
        </div>

        {specialDays.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-zinc-400">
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
                  className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={item.member.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                        {item.member.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1 text-[#0082E6] dark:text-zinc-200">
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
                            <span>{item.churchName}</span>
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
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:bg-white/[0.08] dark:text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="hidden sm:inline">{t('home.sendWish')}</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
