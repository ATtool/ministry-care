import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarCheck,
  Cake,
  ChevronRight,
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
  type AbsenteeAlertItem,
  type FamilyVisitReminderItem,
} from '../utils/helpers';

const HOME_LIST_LIMIT = 8;

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    bundles,
    selectedChurchId,
    specialDaysWindow,
  } = useApp();
  const [quickDrawerOpen, setQuickDrawerOpen] = useState(false);

  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

  const specialDays = useMemo(() => {
    const allMembers = scopedBundles.flatMap((b) =>
      b.members.map((m) => ({
        member: m,
        churchId: b.church.id,
        churchName: b.church.name,
      }))
    );
    return getUpcomingSpecialDays(allMembers, specialDaysWindow);
  }, [scopedBundles, specialDaysWindow]);

  // Strict main-worship attendance and absentee alerts
  const mainWorship = useMemo(() => {
    const alerts: AbsenteeAlertItem[] = [];
    let hasMainSession = false;
    let totalLastAttended = 0;
    let totalLastAbsent = 0;
    let totalYellow = 0;
    let totalRed = 0;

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
      alerts.push(...res.alerts);
    }

    alerts.sort(
      (a, b) =>
        b.consecutiveAbsent - a.consecutiveAbsent ||
        a.member.name.localeCompare(b.member.name)
    );

    return {
      hasMainSession,
      totalLastAttended,
      totalLastAbsent,
      totalYellow,
      totalRed,
      alerts,
    };
  }, [scopedBundles]);

  // House visit reminders, listed family by family
  const visitReminders = useMemo(() => {
    const all: FamilyVisitReminderItem[] = [];
    for (const b of scopedBundles) {
      const res = computeFamilyVisitReminders(
        b.members,
        b.church.id,
        b.church.name
      );
      all.push(...res.overdue, ...res.dueSoon);
    }
    all.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'overdue' ? -1 : 1;
      if (a.daysSince === null && b.daysSince !== null) return -1;
      if (a.daysSince !== null && b.daysSince === null) return 1;
      return (b.daysSince ?? 0) - (a.daysSince ?? 0);
    });
    return all;
  }, [scopedBundles]);

  const visitCounts = useMemo(() => {
    let overdue = 0;
    let dueSoon = 0;
    for (const item of visitReminders) {
      if (item.status === 'overdue') overdue += 1;
      else dueSoon += 1;
    }
    return { overdue, dueSoon };
  }, [visitReminders]);

  const absenceLabel = (level: AbsenteeAlertItem['level']) => {
    if (level === 'red') return t('home.absenceThreeWeeks');
    if (level === 'yellow') return t('home.absenceTwoWeeks');
    return t('home.absenceOneWeek');
  };

  const alertStyles = (level: AbsenteeAlertItem['level']) => {
    if (level === 'red') {
      return {
        badge:
          'bg-red-500/12 text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]',
        dot: 'bg-[#EF4444]',
      };
    }
    if (level === 'yellow') {
      return {
        badge:
          'bg-amber-500/15 text-amber-700 dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]',
        dot: 'bg-[#F59E0B]',
      };
    }
    return {
      badge:
        'bg-slate-500/10 text-slate-600 dark:bg-white/[0.08] dark:text-[#94AFC4]',
      dot: 'bg-slate-400',
    };
  };

  const quickActions = [
    {
      label: t('attendance.takeTab'),
      desc: t('home.mainWorshipTitle'),
      icon: CalendarCheck,
      to: '/attendance',
      cardStyle: 'app-frost-card',
      lightInk: true,
    },
    {
      label: t('analytics.tabTitle'),
      desc: t('analytics.chartSubtitle'),
      icon: BarChart3,
      to: '/attendance?tab=analytics',
      cardStyle: 'app-section',
      lightInk: false,
    },
    {
      label: t('visits.quickLogTab').replace(/^\+\s*/, ''),
      desc: t('home.visitReminderTitle'),
      icon: HeartHandshake,
      to: '/visits?tab=log',
      cardStyle: 'app-section',
      lightInk: false,
    },
    {
      label: t('nav.members'),
      desc: t('members.title'),
      icon: Users,
      to: '/members',
      cardStyle: 'app-lavender-card',
      lightInk: true,
    },
  ];

  return (
    <div className="space-y-3.5 lg:space-y-4">
      <ChurchSelectorBar />

      {/* 2-Box-Per-Row Soft-Box Dashboard Summary Grid */}
      <div className="grid grid-cols-2 gap-3.5">
        {/* Tile 1: Soft-Frost Light Card — Last Main Worship */}
        <button
          type="button"
          onClick={() => navigate('/attendance')}
          className="app-frost-card p-4 text-left transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#475569]">
              {t('home.lastMainAttended')}
            </span>
            <CalendarCheck className="h-4 w-4 text-[#0F1E2E]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F1E2E]">
            {mainWorship.hasMainSession ? mainWorship.totalLastAttended : '—'}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#475569]">
            {mainWorship.hasMainSession
              ? `${mainWorship.totalLastAbsent} ${t('attendance.absent')}`
              : t('home.noMainSessionYet')}
          </p>
        </button>

        {/* Tile 2: Dark Slate Glass Card — Absentee Alerts */}
        <button
          type="button"
          onClick={() => navigate('/attendance?tab=alerts')}
          className="app-section p-4 text-left transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-[#94AFC4]">
              {t('attendance.alertsTab')}
            </span>
            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
            {mainWorship.totalYellow + mainWorship.totalRed}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-[#94AFC4]">
            {t('home.weekTwo')}: {mainWorship.totalYellow} ·{' '}
            {t('home.weekThreePlus')}: {mainWorship.totalRed}
          </p>
        </button>

        {/* Tile 3: Dark Slate Glass Card — House Visits Due */}
        <button
          type="button"
          onClick={() => navigate('/visits?tab=needs')}
          className="app-section p-4 text-left transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-[#94AFC4]">
              {t('home.visitReminderTitle')}
            </span>
            <HeartHandshake className="h-4 w-4 text-[#38BDF8] dark:text-[#7DD3FC]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-[#F8FAFC]">
            {visitCounts.overdue + visitCounts.dueSoon}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-[#94AFC4]">
            {t('home.overdueLabel')}: {visitCounts.overdue} ·{' '}
            {t('home.dueSoonLabel')}: {visitCounts.dueSoon}
          </p>
        </button>

        {/* Tile 4: Soft Lavender Card — Special Days & Quick Analytics */}
        <button
          type="button"
          onClick={() => navigate('/attendance?tab=analytics')}
          className="app-lavender-card p-4 text-left transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#475569]">
              {t('home.specialDaysShort', { count: specialDaysWindow })}
            </span>
            <Cake className="h-4 w-4 text-[#0F1E2E]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F1E2E]">
            {specialDays.length}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#0F1E2E]">
            <BarChart3 className="h-3 w-3" />
            <span>{t('analytics.viewTrend')}</span>
          </p>
        </button>
      </div>

      {/* 2-Box-Per-Row Quick Actions Grid */}
      <div className="grid grid-cols-2 gap-3.5">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => navigate(item.to)}
              className={`${item.cardStyle} flex items-center justify-between gap-2 p-3.5 text-left transition active:scale-[0.98]`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
                    item.lightInk
                      ? 'bg-[#0F1E2E]/10 text-[#0F1E2E]'
                      : 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`truncate text-xs font-bold sm:text-sm ${
                      item.lightInk
                        ? 'text-[#0F1E2E]'
                        : 'text-[#0F1E2E] dark:text-[#F8FAFC]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p
                    className={`truncate text-[10px] sm:text-[11px] ${
                      item.lightInk
                        ? 'text-[#475569]'
                        : 'text-slate-500 dark:text-[#94AFC4]'
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`h-4 w-4 shrink-0 ${
                  item.lightInk
                    ? 'text-[#475569]'
                    : 'text-slate-400 dark:text-[#94AFC4]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Main Worship Attendance & Alerts */}
      <section className="app-section overflow-hidden">
        <div className="border-b border-slate-200/70 px-4 py-3.5 dark:border-[rgba(148,179,204,0.14)]">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-[#10B981]" />
            <h2 className="text-sm font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
              {t('home.mainWorshipTitle')}
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94AFC4]">
            {t('home.mainWorshipOnlyNote')}
          </p>

          {mainWorship.hasMainSession && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-semibold text-emerald-700 dark:bg-[#10B981]/20 dark:text-[#6EE7B7]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                {mainWorship.totalLastAttended} {t('attendance.present')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-0.5 font-semibold text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                {mainWorship.totalLastAbsent} {t('attendance.absent')}
              </span>
              {mainWorship.totalYellow > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-700 dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                  {t('home.alertChip', {
                    level: t('home.weekTwo'),
                    count: mainWorship.totalYellow,
                  })}
                </span>
              )}
              {mainWorship.totalRed > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2.5 py-0.5 font-semibold text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                  {t('home.alertChip', {
                    level: t('home.weekThreePlus'),
                    count: mainWorship.totalRed,
                  })}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2 p-3.5">
          {!mainWorship.hasMainSession ? (
            <p className="app-subcard border-dashed px-3 py-4 text-xs text-slate-500 dark:text-[#94AFC4]">
              {t('home.noMainSessionYet')}
            </p>
          ) : mainWorship.alerts.length === 0 ? (
            <p className="app-subcard border-dashed px-3 py-4 text-xs text-emerald-700 dark:text-[#6EE7B7]">
              {t('home.noMainAlerts')}
            </p>
          ) : (
            <>
              {mainWorship.alerts.slice(0, HOME_LIST_LIMIT).map((item) => {
                const style = alertStyles(item.level);
                return (
                  <button
                    key={`${item.churchId}_${item.member.id}`}
                    type="button"
                    onClick={() => navigate('/attendance?tab=alerts')}
                    className="app-subcard flex w-full items-center justify-between gap-2.5 p-2.5 text-left transition active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={item.member.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
                          {item.member.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-[#94AFC4]">
                          {scopedBundles.length > 1
                            ? `${item.churchName} · `
                            : ''}
                          {absenceLabel(item.level)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${style.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                      {item.consecutiveAbsent >= 3
                        ? t('home.weekThreePlus')
                        : item.consecutiveAbsent === 2
                          ? t('home.weekTwo')
                          : t('home.weekOne')}
                    </span>
                  </button>
                );
              })}
              {mainWorship.alerts.length > HOME_LIST_LIMIT && (
                <button
                  type="button"
                  onClick={() => navigate('/attendance?tab=alerts')}
                  className="app-subcard flex w-full items-center justify-center gap-1 py-2 text-[11px] font-semibold text-[#0284C7] dark:text-[#7DD3FC]"
                >
                  {t('home.viewAllAlerts', {
                    count: mainWorship.alerts.length,
                  })}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* House Visit Reminders */}
      <section className="app-section overflow-hidden">
        <div className="border-b border-slate-200/70 px-4 py-3.5 dark:border-[rgba(148,179,204,0.14)]">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-[#F59E0B]" />
            <h2 className="text-sm font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
              {t('home.visitReminderTitle')}
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94AFC4]">
            {t('home.visitSectionDesc')}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 font-semibold text-amber-700 dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
              {visitCounts.dueSoon} {t('home.dueSoon')}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2.5 py-0.5 font-semibold text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
              {visitCounts.overdue} {t('home.overdue')}
            </span>
          </div>
        </div>

        <div className="space-y-2 p-3.5">
          {visitReminders.length === 0 ? (
            <p className="app-subcard border-dashed px-3 py-4 text-xs text-emerald-700 dark:text-[#6EE7B7]">
              {t('home.noVisitReminders')}
            </p>
          ) : (
            <>
              {visitReminders.slice(0, HOME_LIST_LIMIT).map((item) => {
                const overdue = item.status === 'overdue';
                return (
                  <button
                    key={`${item.churchId}_${item.familyKey}`}
                    type="button"
                    onClick={() => navigate('/visits?tab=needs')}
                    className="app-subcard flex w-full items-center justify-between gap-2.5 p-2.5 text-left transition active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          overdue
                            ? 'bg-red-500/12 text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]'
                            : 'bg-amber-500/15 text-amber-700 dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]'
                        }`}
                      >
                        <HeartHandshake className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
                          {item.headName}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-[#94AFC4]">
                          {t('home.familyMembersCount', {
                            count: item.memberCount,
                          })}
                          {scopedBundles.length > 1
                            ? ` · ${item.churchName}`
                            : ''}
                          {' · '}
                          {item.daysSince === null
                            ? t('home.neverVisited')
                            : t('home.lastVisitDaysAgo', {
                                count: item.daysSince,
                              })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        overdue
                          ? 'bg-red-500/12 text-red-600 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]'
                          : 'bg-amber-500/15 text-amber-700 dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]'
                      }`}
                    >
                      {overdue ? t('home.overdueLabel') : t('home.dueSoonLabel')}
                    </span>
                  </button>
                );
              })}
              {visitReminders.length > HOME_LIST_LIMIT && (
                <button
                  type="button"
                  onClick={() => navigate('/visits?tab=needs')}
                  className="app-subcard flex w-full items-center justify-center gap-1 py-2 text-[11px] font-semibold text-[#0284C7] dark:text-[#7DD3FC]"
                >
                  {t('home.viewAllVisits', { count: visitReminders.length })}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Special Days List */}
      <section className="app-section overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-4 py-3.5 dark:border-[rgba(148,179,204,0.14)]">
          <div className="flex items-center gap-2">
            <Cake className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
            <h2 className="text-sm font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
              {t('home.specialDaysTitle', { count: specialDaysWindow })}
            </h2>
          </div>
          <span className="rounded-full bg-[#DCE4EC] px-2.5 py-0.5 text-[10px] font-bold text-[#0F1E2E]">
            {specialDays.length}
          </span>
        </div>

        {specialDays.length === 0 ? (
          <p className="px-4 py-4 text-xs text-slate-500 dark:text-[#94AFC4]">
            {t('home.noSpecialDays', { count: specialDaysWindow })}
          </p>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-[rgba(148,179,204,0.12)]">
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
                      <p className="truncate text-sm font-semibold text-[#0F1E2E] dark:text-[#F8FAFC]">
                        {item.member.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-[#94AFC4]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#0284C7] dark:text-[#7DD3FC]">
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
                            <span className="text-[#0284C7] dark:text-[#7DD3FC]">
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
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/12 text-emerald-700 transition active:scale-95 dark:bg-[#10B981]/20 dark:text-[#6EE7B7] sm:w-auto sm:gap-1.5 sm:px-3"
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
      </section>

      {/* Circular FAB Overlay */}
      <button
        type="button"
        onClick={() => setQuickDrawerOpen(true)}
        aria-label={t('home.quickActions')}
        className="app-fab"
      >
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </button>

      {/* Quick Actions Drawer / Modal */}
      {quickDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="app-modal-panel max-w-md p-4 sm:p-5">
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20 sm:hidden" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F1E2E] dark:text-[#F8FAFC]">
                {t('home.quickActions')}
              </h2>
              <button
                type="button"
                onClick={() => setQuickDrawerOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-[#94AFC4] dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {quickActions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setQuickDrawerOpen(false);
                      navigate(item.to);
                    }}
                    className={`${item.cardStyle} flex flex-col justify-between gap-2 p-3.5 text-left transition active:scale-[0.98]`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-2xl ${
                        item.lightInk
                          ? 'bg-[#0F1E2E]/10 text-[#0F1E2E]'
                          : 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p
                        className={`text-xs font-bold sm:text-sm ${
                          item.lightInk
                            ? 'text-[#0F1E2E]'
                            : 'text-[#0F1E2E] dark:text-[#F8FAFC]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          item.lightInk
                            ? 'text-[#475569]'
                            : 'text-slate-500 dark:text-[#94AFC4]'
                        }`}
                      >
                        {item.desc}
                      </p>
                    </div>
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
