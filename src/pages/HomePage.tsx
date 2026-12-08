import React, { useMemo, useState } from 'react';
import {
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
          'bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]',
        dot: 'bg-[#EF4444]',
        card: 'border-red-200/80 dark:border-[#EF4444]/30',
      };
    }
    if (level === 'yellow') {
      return {
        badge:
          'bg-amber-500/15 text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]',
        dot: 'bg-[#F59E0B]',
        card: 'border-amber-200/80 dark:border-[#F59E0B]/30',
      };
    }
    return {
      badge:
        'bg-slate-500/10 text-slate-600 dark:bg-white/[0.06] dark:text-[#94A3B8]',
      dot: 'bg-slate-400',
      card: 'border-slate-200/80 dark:border-white/[0.08]',
    };
  };

  const quickActions = [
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
  ];

  return (
    <div className="space-y-3 lg:space-y-4">
      <ChurchSelectorBar />

      {/* Main Worship Attendance & Alerts */}
      <section className="app-section neon-glow-green overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3 dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-emerald-600 dark:text-[#4ADE80]" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t('home.mainWorshipTitle')}
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
            {t('home.mainWorshipOnlyNote')}
          </p>

          {mainWorship.hasMainSession && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-[#15803D]/30 dark:text-[#4ADE80]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                {mainWorship.totalLastAttended} {t('attendance.present')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 font-semibold text-red-600 dark:bg-[#DC2626]/20 dark:text-[#F87171]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
                {mainWorship.totalLastAbsent} {t('attendance.absent')}
              </span>
              {mainWorship.totalYellow > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                  {t('home.alertChip', {
                    level: t('home.weekTwo'),
                    count: mainWorship.totalYellow,
                  })}
                </span>
              )}
              {mainWorship.totalRed > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2 py-0.5 font-semibold text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]">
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

        <div className="space-y-2 p-3">
          {!mainWorship.hasMainSession ? (
            <p className="rounded-2xl border border-dashed border-slate-200/80 px-3 py-4 text-xs text-slate-500 dark:border-white/[0.08] dark:text-[#94A3B8]">
              {t('home.noMainSessionYet')}
            </p>
          ) : mainWorship.alerts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-emerald-200/80 px-3 py-4 text-xs text-emerald-700 dark:border-[#22C55E]/25 dark:text-[#4ADE80]">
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
                    className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border bg-[#F8FAFC] p-2.5 text-left transition active:scale-[0.99] dark:bg-[#0D0E13] ${style.card}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={item.member.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                          {item.member.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                          {scopedBundles.length > 1
                            ? `${item.churchName} · `
                            : ''}
                          {absenceLabel(item.level)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}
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
                  className="flex w-full items-center justify-center gap-1 rounded-2xl border border-slate-200/80 py-2 text-[11px] font-semibold text-[#0082E6] dark:border-white/[0.08] dark:text-[#2DD4BF]"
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
      <section className="app-section neon-glow-amber overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3 dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-amber-600 dark:text-[#FCD34D]" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t('home.visitReminderTitle')}
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
            {t('home.visitSectionDesc')}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 font-semibold text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
              {visitCounts.dueSoon} {t('home.dueSoon')}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2 py-0.5 font-semibold text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
              {visitCounts.overdue} {t('home.overdue')}
            </span>
          </div>
        </div>

        <div className="space-y-2 p-3">
          {visitReminders.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-emerald-200/80 px-3 py-4 text-xs text-emerald-700 dark:border-[#22C55E]/25 dark:text-[#4ADE80]">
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
                    className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border bg-[#F8FAFC] p-2.5 text-left transition active:scale-[0.99] dark:bg-[#0D0E13] ${
                      overdue
                        ? 'border-red-200/80 dark:border-[#EF4444]/30'
                        : 'border-amber-200/80 dark:border-[#F59E0B]/30'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          overdue
                            ? 'bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]'
                            : 'bg-amber-500/15 text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]'
                        }`}
                      >
                        <HeartHandshake className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                          {item.headName}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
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
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        overdue
                          ? 'bg-red-500/12 text-red-600 dark:bg-[#DC2626]/25 dark:text-[#F87171]'
                          : 'bg-amber-500/15 text-amber-700 dark:bg-[#D97706]/25 dark:text-[#FCD34D]'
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
                  className="flex w-full items-center justify-center gap-1 rounded-2xl border border-slate-200/80 py-2 text-[11px] font-semibold text-[#0082E6] dark:border-white/[0.08] dark:text-[#2DD4BF]"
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
      <section className="app-section neon-glow-blue overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <Cake className="h-4 w-4 text-[#0082E6] dark:text-[#3B82F6]" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t('home.specialDaysTitle', { count: specialDaysWindow })}
            </h2>
          </div>
          <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-[#0082E6] dark:bg-[#3B82F6]/20 dark:text-[#60A5FA]">
            {specialDays.length}
          </span>
        </div>

        {specialDays.length === 0 ? (
          <p className="px-4 py-4 text-xs text-slate-500 dark:text-[#94A3B8]">
            {t('home.noSpecialDays', { count: specialDaysWindow })}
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
      </section>

      {/* Circular Neon-Cyan FAB Overlay */}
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
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/20 sm:hidden" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('home.quickActions')}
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
