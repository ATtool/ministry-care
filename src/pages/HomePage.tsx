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
    <div className="space-y-2.5 lg:space-y-4">
      <ChurchSelectorBar />

      {/* 1. Pending Manager Approvals Slim Alert */}
      {pendingApprovalsCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('/approvals')}
          className="app-section flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition active:bg-slate-50 dark:active:bg-white/[0.03]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Bell className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {t('home.pendingApprovalsTitle')}
              </p>
              <p className="text-xs text-amber-600 dark:text-amber-400">
                {t('home.changesWaiting', { count: pendingApprovalsCount })}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" />
        </button>
      )}

      {/* Paytm-style Quick Actions Hero Strip */}
      <div className="app-section bg-gradient-to-b from-[#EBF7FF] to-white px-2 py-3.5 dark:from-[#0A0A0C] dark:to-[#0A0A0C]">
        <div className="grid grid-cols-4 gap-1">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.to}
                type="button"
                onClick={() => navigate(act.to)}
                className="flex flex-col items-center justify-center gap-1.5 py-1 transition active:scale-95"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#002E6E] shadow-[0_1px_3px_rgba(0,46,110,0.08)] dark:bg-[#18181B] dark:text-white dark:shadow-none">
                  <Icon className="h-5 w-5 text-[#0082E6] dark:text-white" strokeWidth={1.9} />
                </span>
                <span className="max-w-full truncate px-1 text-[11px] font-semibold text-[#002E6E] dark:text-zinc-200">
                  {act.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Simple Summary List (Zero Nested Boxes) */}
      <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
        {/* Main Worship Row */}
        <button
          type="button"
          onClick={() => navigate('/attendance?tab=alerts')}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-slate-50 dark:active:bg-white/[0.03]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#0082E6] dark:bg-[#161618] dark:text-white">
              <CalendarCheck className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t('home.mainWorshipTitle')}
              </p>
              {!mainAttendanceStats.hasMainSession ? (
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {t('home.noMainSessionYet')}
                </p>
              ) : (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-white">
                      {mainAttendanceStats.totalLastAttended}
                    </strong>{' '}
                    {t('attendance.present')}
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-white">
                      {mainAttendanceStats.totalLastAbsent}
                    </strong>{' '}
                    {t('attendance.absent')}
                  </span>
                  {(mainAttendanceStats.totalYellow > 0 || mainAttendanceStats.totalRed > 0) && (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 font-medium text-red-600 dark:text-red-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        {mainAttendanceStats.totalYellow + mainAttendanceStats.totalRed} alerts
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" />
        </button>

        {/* House Visits Row */}
        <button
          type="button"
          onClick={() => navigate('/visits?tab=needs')}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-slate-50 dark:active:bg-white/[0.03]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#0082E6] dark:bg-[#161618] dark:text-white">
              <HeartHandshake className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t('home.visitReminderTitle')}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {visitStats.dueSoon}
                  </strong>{' '}
                  {t('home.dueSoon')}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {visitStats.overdue}
                  </strong>{' '}
                  {t('home.overdue')}
                </span>
              </div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" />
        </button>
      </div>

      {/* Special Days List */}
      <div className="app-section overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/[0.06]">
          <Cake className="h-4 w-4 text-[#0082E6] dark:text-white" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t('home.specialDaysTitle')}
          </h2>
        </div>

        {specialDays.length === 0 ? (
          <p className="px-4 py-4 text-xs text-slate-500 dark:text-zinc-400">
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
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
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
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 active:scale-95 dark:bg-[#18181B] dark:text-emerald-400 sm:w-auto sm:gap-1.5 sm:px-3"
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
    </div>
  );
};
